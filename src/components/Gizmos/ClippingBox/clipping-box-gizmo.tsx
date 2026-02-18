import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { useThree } from '@react-three/fiber';

import { useClippingBoxStore, useGizmoKeyboardShortcuts } from '@/stores/clipping-box-store';
import {
  beginLiveClippingDrag,
  endLiveClippingDrag,
  setLiveClippingDragObject,
  updateLiveClippingTransform,
} from '@/core/clipping/clipping-live-transform';

function useStableEdgesGeometry() {
  return useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const edges = new THREE.EdgesGeometry(box);
    // We can dispose the BoxGeometry immediately; EdgesGeometry keeps its own buffer attributes.
    box.dispose();
    return edges;
  }, []);
}

export function ClippingBoxGizmo({ viewportId }: { viewportId: string }) {
  const initViewportBox = useClippingBoxStore((s) => s.initViewportBox);
  const setTransform = useClippingBoxStore((s) => s.setTransform);
  const gizmoToolMode = useClippingBoxStore((s) => s.gizmoToolMode);

  const box = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]);

  useEffect(() => {
    initViewportBox(viewportId);
  }, [initViewportBox, viewportId]);

  const groupRef = useRef<THREE.Group>(null);
  const isDraggingRef = useRef(false);
  const dragInvalidateRafRef = useRef<number | null>(null);
  const edges = useStableEdgesGeometry();

  // Register global keyboard shortcuts (uses reference counting to prevent duplicates)
  useGizmoKeyboardShortcuts();

  useEffect(() => {
    return () => {
      if (dragInvalidateRafRef.current !== null) {
        cancelAnimationFrame(dragInvalidateRafRef.current);
        dragInvalidateRafRef.current = null;
      }
      endLiveClippingDrag(viewportId);
      edges.dispose();
    };
  }, [edges, viewportId]);

  const controls = useThree((s) => s.controls as any | undefined);
  const invalidate = useThree((s) => s.invalidate);

  const styles = useMemo(() => {
    return {
      lineColor: '#6ea8ff',
      handleColor: '#ffd166',
    };
  }, []);
  const transformMode = gizmoToolMode === 'scale' ? 'translate' : gizmoToolMode;
  const dragPlaneRef = useRef(new THREE.Plane());
  const dragStartPointRef = useRef(new THREE.Vector3());
  const dragCurrentPointRef = useRef(new THREE.Vector3());
  const dragStartGroupXRef = useRef(0);

  useLayoutEffect(() => {
    if (!box) return;
    const g = groupRef.current;
    if (!g) return;
    if (isDraggingRef.current) return;
    g.position.set(box.position[0], box.position[1], box.position[2]);
    g.rotation.set(box.rotation[0], box.rotation[1], box.rotation[2]);
    g.scale.set(box.size[0], box.size[1], box.size[2]);
    g.updateMatrixWorld(true);
  }, [
    box?.position[0],
    box?.position[1],
    box?.position[2],
    box?.rotation[0],
    box?.rotation[1],
    box?.rotation[2],
    box?.size[0],
    box?.size[1],
    box?.size[2],
  ]);

  const startDragInvalidateLoop = () => {
    if (dragInvalidateRafRef.current !== null) return;
    const tick = () => {
      dragInvalidateRafRef.current = null;
      if (!isDraggingRef.current) return;
      invalidate();
      dragInvalidateRafRef.current = requestAnimationFrame(tick);
    };
    dragInvalidateRafRef.current = requestAnimationFrame(tick);
  };

  const readTransform = (): {
    position: [number, number, number];
    rotation: [number, number, number];
    size: [number, number, number];
  } | null => {
    const g = groupRef.current;
    if (!g) return null;
    return {
      position: [g.position.x, g.position.y, g.position.z],
      rotation: [g.rotation.x, g.rotation.y, g.rotation.z],
      size: [g.scale.x, g.scale.y, g.scale.z],
    };
  };

  const beginCustomDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!box?.enabled) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    isDraggingRef.current = true;
    dragStartPointRef.current.copy(e.point);
    dragStartGroupXRef.current = g.position.x;
    const cameraForward = new THREE.Vector3();
    e.camera.getWorldDirection(cameraForward);
    dragPlaneRef.current.setFromNormalAndCoplanarPoint(cameraForward, e.point);
    const initial = readTransform();
    if (initial) {
      beginLiveClippingDrag(viewportId, initial);
      setLiveClippingDragObject(viewportId, g);
    }
    startDragInvalidateLoop();
    invalidate();
    if (controls && typeof controls === 'object' && 'enabled' in controls) {
      controls.enabled = false;
    }
    const target = e.target as HTMLElement;
    if (target?.setPointerCapture) {
      target.setPointerCapture(e.pointerId);
    }
  };

  const moveCustomDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!isDraggingRef.current) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    if (!e.ray.intersectPlane(dragPlaneRef.current, dragCurrentPointRef.current)) return;
    const deltaX = dragCurrentPointRef.current.x - dragStartPointRef.current.x;
    g.position.x = dragStartGroupXRef.current + deltaX;
    g.updateMatrixWorld(true);
    const next = readTransform();
    if (next) updateLiveClippingTransform(viewportId, next);
    invalidate();
  };

  const endCustomDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!isDraggingRef.current) return;
    e.stopPropagation();
    isDraggingRef.current = false;
    if (dragInvalidateRafRef.current !== null) {
      cancelAnimationFrame(dragInvalidateRafRef.current);
      dragInvalidateRafRef.current = null;
    }
    const finalTransform = readTransform();
    if (finalTransform) setTransform(viewportId, finalTransform);
    setLiveClippingDragObject(viewportId, null);
    endLiveClippingDrag(viewportId);
    invalidate();
    if (controls && typeof controls === 'object' && 'enabled' in controls) {
      controls.enabled = true;
    }
    const target = e.target as HTMLElement;
    if (target?.releasePointerCapture) {
      target.releasePointerCapture(e.pointerId);
    }
  };

  if (!box?.enabled) return null;

  return (
    <group name="custom-clipping-controls">
      <group ref={groupRef} name="clipping-box">
        <lineSegments geometry={edges} frustumCulled={false} renderOrder={9999}>
          <lineBasicMaterial
            color={styles.lineColor}
            transparent
            opacity={0.95}
            depthTest={false}
            clippingPlanes={[]}
          />
        </lineSegments>
        {transformMode === 'translate' && (
          <group scale={[1 / box.size[0], 1 / box.size[1], 1 / box.size[2]]}>
            <mesh
              position={[0.62, 0, 0]}
              onPointerDown={beginCustomDrag}
              onPointerMove={moveCustomDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              renderOrder={10000}
            >
              <sphereGeometry args={[2.5, 16, 16]} />
              <meshBasicMaterial color={styles.handleColor} depthTest={false} clippingPlanes={[]} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}


