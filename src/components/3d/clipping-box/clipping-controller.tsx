import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { useClippingBoxStore } from '@/stores/clipping-box-store';
import { makeClippingPlanesFromBox } from './clipping-box-planes';
import { getLiveClippingTransform } from './clipping-live-transform';
import { SetClippingTransformCommand, dispatchClippingCommand } from './clipping-commands';

type MaterialBinding = {
  original: THREE.Material | THREE.Material[];
  cloned: THREE.Material | THREE.Material[];
};

// Dev diagnostics: tracks first viewport that encountered a bucket material UUID.
const bucketMaterialSeenByViewport = new Map<string, string>();

export function ClippingController({
  viewportId,
  onAutoFitStateChange,
}: {
  viewportId: string;
  onAutoFitStateChange?: (isAutoFitting: boolean) => void;
}) {
  const isDev = import.meta.env.DEV;
  const clipDiag = useCallback(
    (event: string, payload?: Record<string, unknown>) => {
      if (!isDev) return;
      const t = typeof performance !== 'undefined' ? performance.now() : Date.now();
      console.debug('[ClipDiag][Controller]', { t, viewportId, event, ...(payload ?? {}) });
    },
    [isDev, viewportId]
  );
  
  const invalidate = useThree((s) => s.invalidate);
  const initViewportBox = useClippingBoxStore((s) => s.initViewportBox);
  const setTransform = useClippingBoxStore((s) => s.setTransform);
  const consumeAutoFitPending = useClippingBoxStore((s) => s.consumeAutoFitPending);
  const modelRoot = useClippingBoxStore((s) => s.modelRootByViewportId[viewportId] ?? null);
  const enabled = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.enabled ?? false);
  const boxPosition = useClippingBoxStore(
    (s) => s.boxesByViewportId[viewportId]?.position ?? ([0, 0, 0] as [number, number, number])
  );
  const boxRotation = useClippingBoxStore(
    (s) => s.boxesByViewportId[viewportId]?.rotation ?? ([0, 0, 0] as [number, number, number])
  );
  const boxSize = useClippingBoxStore(
    (s) => s.boxesByViewportId[viewportId]?.size ?? ([100, 100, 20] as [number, number, number])
  );
  const boxMode = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.mode ?? 'inside');
  const clipPlanes = useMemo(
    () =>
      Array.from({ length: 6 }, () => {
        return new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
      }),
    []
  );
  const enabledRef = useRef(enabled);
  const pendingFitRef = useRef(false);
  const fitRetryFramesRef = useRef(0);
  const fitInvalidateRafRef = useRef<number | null>(null);
  const modelBoundsRef = useRef(new THREE.Box3());
  const boundsSizeRef = useRef(new THREE.Vector3());
  const boundsCenterRef = useRef(new THREE.Vector3());
  const clonedMaterialsBySourceUuidRef = useRef(new Map<string, THREE.Material>());
  const managedCloneUuidsRef = useRef(new Set<string>());
  const materialBindingByMeshRef = useRef(new WeakMap<THREE.Mesh, MaterialBinding>());
  const trackedMeshesRef = useRef(new Set<THREE.Mesh>());
  const warnedUnmanagedMeshUuidsRef = useRef(new Set<string>());
  const overlapSeenRef = useRef(new Set<string>());
  const debugActiveSourceFramesRemainingRef = useRef(0);

  const getDiagnosticsSnapshot = useCallback(() => {
    let bindings = 0;
    for (const mesh of trackedMeshesRef.current) {
      if (materialBindingByMeshRef.current.get(mesh)) {
        bindings += 1;
      }
    }
    return {
      viewportId,
      trackedMeshes: trackedMeshesRef.current.size,
      bindings,
      cloneCount: clonedMaterialsBySourceUuidRef.current.size,
    };
  }, [viewportId]);

  const logDiagnostics = useCallback(
    (reason: string) => {
      if (!isDev) return;
      // Keep logs transition-scoped to avoid noisy per-frame output.
      console.debug('[ClippingController] lifecycle', reason, getDiagnosticsSnapshot());
    },
    [getDiagnosticsSnapshot, isDev]
  );

  const warnUnmanagedMaterialOnce = useCallback(
    (mesh: THREE.Mesh) => {
      if (!isDev) return;
      if (warnedUnmanagedMeshUuidsRef.current.has(mesh.uuid)) return;
      warnedUnmanagedMeshUuidsRef.current.add(mesh.uuid);
      console.warn('[ClippingController] skipped clipping write for unmanaged material', {
        viewportId,
        meshName: mesh.name,
        meshUuid: mesh.uuid,
      });
    },
    [isDev, viewportId]
  );

  const isManagedCloneMaterial = useCallback((material: THREE.Material): boolean => {
    return managedCloneUuidsRef.current.has(material.uuid);
  }, []);

  const isManagedCloneMaterialLike = useCallback(
    (material: THREE.Material | THREE.Material[]): boolean => {
      if (Array.isArray(material)) {
        return material.length > 0 && material.every((m) => isManagedCloneMaterial(m));
      }
      return isManagedCloneMaterial(material);
    },
    [isManagedCloneMaterial]
  );

  const createOrReuseMaterialClone = useCallback((sourceMaterial: THREE.Material): THREE.Material => {
    const existing = clonedMaterialsBySourceUuidRef.current.get(sourceMaterial.uuid);
    if (existing) {
      return existing;
    }
    const clone = sourceMaterial.clone();
    clone.clippingPlanes = [];
    clone.needsUpdate = true;
    clonedMaterialsBySourceUuidRef.current.set(sourceMaterial.uuid, clone);
    managedCloneUuidsRef.current.add(clone.uuid);
    return clone;
  }, []);

  const cloneMaterialLike = useCallback(
    (source: THREE.Material | THREE.Material[]): THREE.Material | THREE.Material[] => {
      if (Array.isArray(source)) {
        return source.map((material) => createOrReuseMaterialClone(material));
      }
      return createOrReuseMaterialClone(source);
    },
    [createOrReuseMaterialClone]
  );

  const restoreViewportMaterials = useCallback(() => {
    for (const mesh of trackedMeshesRef.current) {
      const binding = materialBindingByMeshRef.current.get(mesh);
      if (!binding) continue;
      if (mesh.material !== binding.original) {
        mesh.material = binding.original;
      }
      materialBindingByMeshRef.current.delete(mesh);
    }
    trackedMeshesRef.current.clear();
  }, []);

  const disposeViewportMaterialClones = useCallback(() => {
    for (const material of clonedMaterialsBySourceUuidRef.current.values()) {
      material.dispose();
    }
    clonedMaterialsBySourceUuidRef.current.clear();
    managedCloneUuidsRef.current.clear();
  }, []);

  const restoreAndDisposeViewportScopedClippingMaterials = useCallback(() => {
    restoreViewportMaterials();
    disposeViewportMaterialClones();
    warnedUnmanagedMeshUuidsRef.current.clear();
  }, [disposeViewportMaterialClones, restoreViewportMaterials]);

  const ensureViewportScopedMaterial = useCallback(
    (mesh: THREE.Mesh) => {
      const binding = materialBindingByMeshRef.current.get(mesh);
      if (!binding) {
        const original = mesh.material;
        const cloned = cloneMaterialLike(original);
        mesh.material = cloned;
        materialBindingByMeshRef.current.set(mesh, { original, cloned });
        trackedMeshesRef.current.add(mesh);
        return;
      }

      // React can replace mesh.material during updates; when that happens, rebind to fresh clones.
      if (mesh.material !== binding.cloned) {
        if (isManagedCloneMaterialLike(mesh.material)) {
          // Ignore transient assignments to managed clones; keep original binding stable.
          mesh.material = binding.cloned;
          return;
        }
        binding.original = mesh.material;
        binding.cloned = cloneMaterialLike(mesh.material);
        mesh.material = binding.cloned;
      }
    },
    [cloneMaterialLike, isManagedCloneMaterialLike]
  );

  const stopFitInvalidateLoop = useCallback(() => {
    if (fitInvalidateRafRef.current !== null) {
      cancelAnimationFrame(fitInvalidateRafRef.current);
      fitInvalidateRafRef.current = null;
    }
  }, []);

  const startFitInvalidateLoop = useCallback(() => {
    if (fitInvalidateRafRef.current !== null) return;
    const tick = () => {
      fitInvalidateRafRef.current = null;
      if (!enabledRef.current) return;
      if (!pendingFitRef.current || fitRetryFramesRef.current <= 0) return;
      invalidate();
      fitInvalidateRafRef.current = requestAnimationFrame(tick);
    };
    fitInvalidateRafRef.current = requestAnimationFrame(tick);
  }, [invalidate]);

  useEffect(() => {
    initViewportBox(viewportId);
  }, [initViewportBox, viewportId]);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      stopFitInvalidateLoop();
      restoreAndDisposeViewportScopedClippingMaterials();
      // logDiagnostics('disabled-cleanup');
    }
  }, [enabled, logDiagnostics, restoreAndDisposeViewportScopedClippingMaterials, stopFitInvalidateLoop]);

  useEffect(() => {
    return () => {
      stopFitInvalidateLoop();
      restoreAndDisposeViewportScopedClippingMaterials();
      if (isDev) {
        for (const [materialUuid, ownerViewportId] of bucketMaterialSeenByViewport.entries()) {
          if (ownerViewportId === viewportId) {
            bucketMaterialSeenByViewport.delete(materialUuid);
          }
        }
      }
      // logDiagnostics('unmount-cleanup');
    };
  }, [isDev, logDiagnostics, restoreAndDisposeViewportScopedClippingMaterials, stopFitInvalidateLoop, viewportId]);

  useEffect(() => {
    if (!enabled) return;
    // If model root swaps while clipping is active, clear stale bindings from old root.
    restoreAndDisposeViewportScopedClippingMaterials();
    // logDiagnostics('model-root-swap-cleanup');
  }, [enabled, logDiagnostics, modelRoot, restoreAndDisposeViewportScopedClippingMaterials]);

  useEffect(() => {
    // Auto-fit once on a true toggle-on transition, not on component remount.
    let canStartAutoFit = false;
    if (enabled && modelRoot) {
      const bounds = modelBoundsRef.current.setFromObject(modelRoot);
      if (!bounds.isEmpty()) {
        const size = bounds.getSize(boundsSizeRef.current);
        canStartAutoFit = size.lengthSq() > 1e-8;
      }
    }

    // Important: consume pending only when model bounds are ready, otherwise
    // the one-shot flag can be lost before auto-fit has a chance to commit.
    if (enabled && canStartAutoFit && consumeAutoFitPending(viewportId)) {
      pendingFitRef.current = true;
      fitRetryFramesRef.current = 90;
      onAutoFitStateChange?.(true);
      debugActiveSourceFramesRemainingRef.current = 12;
      // clipDiag('autoFit:queued', {
      //   fitRetryFrames: fitRetryFramesRef.current,
      //   storeTransform: {
      //     position: boxPosition,
      //     rotation: boxRotation,
      //     size: boxSize,
      //   },
      // });
      startFitInvalidateLoop();
      invalidate();
    }
    if (!enabled) {
      pendingFitRef.current = false;
      fitRetryFramesRef.current = 0;
      onAutoFitStateChange?.(false);
      debugActiveSourceFramesRemainingRef.current = 0;
      // clipDiag('enabled:false', {
      //   storeTransform: {
      //     position: boxPosition,
      //     rotation: boxRotation,
      //     size: boxSize,
      //   },
      // });
      stopFitInvalidateLoop();
      invalidate();
    }
  }, [
    boxPosition,
    boxRotation,
    boxSize,
    clipDiag,
    consumeAutoFitPending,
    enabled,
    invalidate,
    modelRoot,
    onAutoFitStateChange,
    startFitInvalidateLoop,
    stopFitInvalidateLoop,
    viewportId,
  ]);

  useEffect(() => {
    // In demand mode, clipping state transitions must explicitly request a frame.
    // This covers persisted transform/mode updates outside drag + auto-fit loops.
    invalidate();
  }, [
    enabled,
    boxMode,
    boxPosition[0],
    boxPosition[1],
    boxPosition[2],
    boxRotation[0],
    boxRotation[1],
    boxRotation[2],
    boxSize[0],
    boxSize[1],
    boxSize[2],
    modelRoot,
    invalidate,
  ]);

  useFrame(() => {
    if (!enabled) return;

    if (pendingFitRef.current && fitRetryFramesRef.current > 0) {
      fitRetryFramesRef.current -= 1;
      if (modelRoot) {
        const bounds = modelBoundsRef.current.setFromObject(modelRoot);
        if (!bounds.isEmpty()) {
          const size = bounds.getSize(boundsSizeRef.current);
          if (size.lengthSq() > 1e-8) {
            const center = bounds.getCenter(boundsCenterRef.current);
            const padding = 1.1;
            const nextPosition: [number, number, number] = [center.x, center.y, center.z];
            const nextRotation: [number, number, number] = [0, 0, 0];
            const nextSize: [number, number, number] = [size.x * padding, size.y * padding, size.z * padding];
            // Route auto-fit through command bus so first-fit transform is undoable.
            dispatchClippingCommand(
              new SetClippingTransformCommand(
                viewportId,
                { position: boxPosition, rotation: boxRotation, size: boxSize },
                { position: nextPosition, rotation: nextRotation, size: nextSize },
                setTransform
              )
            );
            // clipDiag('autoFit:commit', {
            //   before: { position: boxPosition, rotation: boxRotation, size: boxSize },
            //   after: { position: nextPosition, rotation: nextRotation, size: nextSize },
            // });
            pendingFitRef.current = false;
            fitRetryFramesRef.current = 0;
            onAutoFitStateChange?.(false);
            stopFitInvalidateLoop();
          }
        }
      }
      if (fitRetryFramesRef.current <= 0 && pendingFitRef.current) {
        pendingFitRef.current = false;
        onAutoFitStateChange?.(false);
        stopFitInvalidateLoop();
      }
    }

    let clippingPlanes: THREE.Plane[] = [];
    let clipIntersection = false;
    const live = getLiveClippingTransform(viewportId);
    // Read the latest store snapshot in-frame to avoid a one-frame stale fallback
    // after live drag state is cleared but before selector-driven re-render lands.
    const latestBox = useClippingBoxStore.getState().boxesByViewportId[viewportId];
    const latestPosition = latestBox?.position ?? boxPosition;
    const latestRotation = latestBox?.rotation ?? boxRotation;
    const latestSize = latestBox?.size ?? boxSize;
    // Prefer live drag transform/object for per-frame clipping updates.
    // Fall back to persisted store transform when not dragging.
    const activeTransform =
      live?.dragging && live.dragObject
        ? {
            position: [live.dragObject.position.x, live.dragObject.position.y, live.dragObject.position.z] as [
              number,
              number,
              number,
            ],
            rotation: [live.dragObject.rotation.x, live.dragObject.rotation.y, live.dragObject.rotation.z] as [
              number,
              number,
              number,
            ],
            size: [live.dragObject.scale.x, live.dragObject.scale.y, live.dragObject.scale.z] as [number, number, number],
          }
        : live?.dragging && live.transform
          ? live.transform
          : { position: latestPosition, rotation: latestRotation, size: latestSize };
    if (isDev && debugActiveSourceFramesRemainingRef.current > 0) {
      debugActiveSourceFramesRemainingRef.current -= 1;

     // @ts-ignore TS6133: keep dev diagnostic helper defined even when call sites are toggled off
      const source = live?.dragging && live.dragObject ? 'live.dragObject' : live?.dragging && live.transform ? 'live.transform' : 'store.latest';
      // clipDiag('activeTransformSource', {
      //   source,
      //   liveDragging: !!live?.dragging,
      //   activeTransform,
      // });
    }
    // Convert current box transform into 6 world clipping planes.
    const next = makeClippingPlanesFromBox(activeTransform, boxMode);
    clipIntersection = next.clipIntersection;
    clippingPlanes = clipPlanes;
    // Reuse stable Plane objects and only copy coefficients each frame.
    for (let i = 0; i < clipPlanes.length; i++) {
      const targetPlane = clipPlanes[i];
      const srcPlane = next.planes[i];
      if (!targetPlane || !srcPlane) continue;
      targetPlane.copy(srcPlane);
    }
    const applyMaterialClipping = (material: THREE.Material) => {
      const materialWithClipping = material as THREE.Material & {
        clippingPlanes?: THREE.Plane[];
        clipIntersection?: boolean;
        needsUpdate?: boolean;
      };
      const planesChanged = materialWithClipping.clippingPlanes !== clippingPlanes;
      const intersectionChanged = materialWithClipping.clipIntersection !== clipIntersection;
      if (!planesChanged && !intersectionChanged) return;
      // Materials clip fragments where plane distance is negative;
      // clipIntersection controls union vs intersection of the 6 half-spaces.
      materialWithClipping.clippingPlanes = clippingPlanes;
      materialWithClipping.clipIntersection = clipIntersection;
      materialWithClipping.needsUpdate = true;
    };

    modelRoot?.traverse((object3d) => {
      const mesh = object3d as THREE.Mesh;
      if (!mesh.isMesh) return;
      const isBucketMesh = mesh.name.startsWith('instanced:') || mesh.name.startsWith('mesh:');
      if (isDev && isBucketMesh) {
        const materialBeforeBinding = mesh.material;
        if (materialBeforeBinding) {
          const materialUuids = Array.isArray(materialBeforeBinding)
            ? materialBeforeBinding.map((m) => m.uuid)
            : [materialBeforeBinding.uuid];
          for (const materialUuid of materialUuids) {
            const previousViewportId = bucketMaterialSeenByViewport.get(materialUuid);
            if (!previousViewportId) {
              bucketMaterialSeenByViewport.set(materialUuid, viewportId);
              continue;
            }
            if (previousViewportId !== viewportId) {
              const dedupeKey = `${mesh.uuid}|${materialUuid}|${previousViewportId}|${viewportId}`;
              if (!overlapSeenRef.current.has(dedupeKey)) {
                overlapSeenRef.current.add(dedupeKey);
                // console.warn('[ClippingDiag] bucket material UUID overlap across viewports', {
                //   meshName: mesh.name,
                //   meshUuid: mesh.uuid,
                //   materialUuid,
                //   firstViewportId: previousViewportId,
                //   currentViewportId: viewportId,
                // });
              }
            }
          }
        }
      }
      ensureViewportScopedMaterial(mesh);
      const { material } = mesh;
      if (!material) return;
      // Safety: never write clipping state onto non-managed materials.
      if (!isManagedCloneMaterialLike(material)) {
        warnUnmanagedMaterialOnce(mesh);
        return;
      }
      if (Array.isArray(material)) {
        material.forEach(applyMaterialClipping);
        return;
      }
      applyMaterialClipping(material);
    });
  });

  return null;
}
