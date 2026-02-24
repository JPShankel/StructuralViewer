import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { View } from '@react-three/drei';
import * as THREE from 'three';

import { ClippingBoxGizmo } from '@/components/Gizmos/ClippingBox';
import { EcsMeshEngine } from '@/components/3d/EcsDataToThreeMeshPipeline/EcsMeshEngine';
import { makeClippingPlanesFromBox } from '@/core/clipping/ClippingBoxPlanes';
import { getLiveClippingTransform } from '@/core/clipping/ClippingLiveTransform';
import { SetClippingTransformCommand, dispatchClippingCommand } from '@/core/clipping/commands';
import { useClippingBoxStore } from '@/stores/clipping-box-store';
import Setup from './Setup/Setup';

function Clipper({ viewportId }: { viewportId: string }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const initViewportBox = useClippingBoxStore((s) => s.initViewportBox);
  const setTransform = useClippingBoxStore((s) => s.setTransform);
  const enabled = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.enabled ?? false);
  const boxPosition = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.position ?? ([0, 0, 0] as [number, number, number]));
  const boxRotation = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.rotation ?? ([0, 0, 0] as [number, number, number]));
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
  const modelRootRef = useRef<THREE.Group | null>(null);
  const prevEnabledRef = useRef(false);
  const enabledRef = useRef(enabled);
  const pendingFitRef = useRef(false);
  const fitRetryFramesRef = useRef(0);
  const fitInvalidateRafRef = useRef<number | null>(null);
  const modelBoundsRef = useRef(new THREE.Box3());
  const boundsSizeRef = useRef(new THREE.Vector3());
  const boundsCenterRef = useRef(new THREE.Vector3());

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
    if (gl instanceof THREE.WebGLRenderer) {
      gl.localClippingEnabled = enabled;
    }
  }, [enabled, gl]);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      stopFitInvalidateLoop();
    }
  }, [enabled, stopFitInvalidateLoop]);

  useEffect(() => {
    return () => {
      stopFitInvalidateLoop();
    };
  }, [stopFitInvalidateLoop]);

  useEffect(() => {
    // Auto-fit once when clipping is enabled so box scale matches current model bounds.
    if (enabled && !prevEnabledRef.current) {
      pendingFitRef.current = true;
      fitRetryFramesRef.current = 90;
      startFitInvalidateLoop();
      invalidate();
    }
    if (!enabled) {
      pendingFitRef.current = false;
      fitRetryFramesRef.current = 0;
      stopFitInvalidateLoop();
      invalidate();
    }
    prevEnabledRef.current = enabled;
  }, [enabled, invalidate, startFitInvalidateLoop, stopFitInvalidateLoop]);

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
    invalidate,
  ]);

  useFrame(() => {
    if (!(gl instanceof THREE.WebGLRenderer)) return;
    gl.localClippingEnabled = enabled;

    if (enabled && pendingFitRef.current && fitRetryFramesRef.current > 0) {
      fitRetryFramesRef.current -= 1;
      const root = modelRootRef.current;
      if (root) {
        const bounds = modelBoundsRef.current.setFromObject(root);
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
            pendingFitRef.current = false;
            fitRetryFramesRef.current = 0;
            stopFitInvalidateLoop();
          }
        }
      }
    }

    let clippingPlanes: THREE.Plane[] = [];
    let clipIntersection = false;
    if (enabled) {
      const live = getLiveClippingTransform(viewportId);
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
            : { position: boxPosition, rotation: boxRotation, size: boxSize };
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

    modelRootRef.current?.traverse((object3d) => {
      const mesh = object3d as THREE.Mesh;
      if (!mesh.isMesh) return;
      const { material } = mesh;
      if (!material) return;
      if (Array.isArray(material)) {
        material.forEach(applyMaterialClipping);
        return;
      }
      applyMaterialClipping(material);
    });
  });

  return (
    <group name="ecs-model-clipper">
      <group ref={modelRootRef}>
        <EcsMeshEngine viewportId={viewportId} />
      </group>
    </group>
  );
}

export default function ViewportScene({ viewportId }: { viewportId: string }) {
  return (
    <View
      // Important: this is an HTML tracking element that defines the scissor rect.
      // It must take up the full viewport panel area.
      style={{ width: '100%', height: '100%', background: 'transparent' }}
      // Keep a stable id for debugging / querying.
      id={`viewport-view-${viewportId}`}
      // Used to distinguish real viewport views from other elements (e.g. #viewport-container).
      data-viewport-view="true"
    >
      <Setup viewportId={viewportId} />
      <ClippingBoxGizmo viewportId={viewportId} />
      <Clipper viewportId={viewportId} />
    </View>
  );
}
