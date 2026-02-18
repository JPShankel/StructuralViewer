import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { TransformControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';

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
    };
  }, []);
  const transformMode = gizmoToolMode === 'scale' ? 'translate' : gizmoToolMode;
  const DEBUG_AUTO_MOVE_BOX = true;
  const AUTO_MOVE_AMPLITUDE = 80;
  const AUTO_MOVE_SPEED = 0.5;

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

  useFrame((state) => {
    if (!box?.enabled) return;
    if (!DEBUG_AUTO_MOVE_BOX) return;
    const g = groupRef.current;
    if (!g) return;

    const t = state.clock.getElapsedTime();
    const autoX = box.position[0] + AUTO_MOVE_AMPLITUDE * Math.sin(t * AUTO_MOVE_SPEED);
    g.position.set(autoX, box.position[1], box.position[2]);
    g.rotation.set(box.rotation[0], box.rotation[1], box.rotation[2]);
    g.scale.set(box.size[0], box.size[1], box.size[2]);
    g.updateMatrixWorld(true);

    if (!isDraggingRef.current) {
      isDraggingRef.current = true;
      const initial = readTransform();
      if (initial) {
        beginLiveClippingDrag(viewportId, initial);
        setLiveClippingDragObject(viewportId, g);
      }
    }

    const next = readTransform();
    if (next) updateLiveClippingTransform(viewportId, next);
    invalidate();
  });

  if (!box?.enabled) return null;

  return (
    <TransformControls
      enabled={!DEBUG_AUTO_MOVE_BOX}
      mode={transformMode}
      onMouseDown={() => {
        isDraggingRef.current = true;
        const initial = readTransform();
        if (initial) {
          beginLiveClippingDrag(viewportId, initial);
          setLiveClippingDragObject(viewportId, groupRef.current);
        }
        // Debug: verify drag lifecycle starts and initial transform snapshot.
        // eslint-disable-next-line no-console
        // console.log('[gizmo] drag start', { viewportId, initial });
        startDragInvalidateLoop();
        invalidate();
        if (controls && typeof controls === 'object' && 'enabled' in controls) {
          controls.enabled = false;
        }
      }}
      onMouseUp={() => {
        isDraggingRef.current = false;
        if (dragInvalidateRafRef.current !== null) {
          cancelAnimationFrame(dragInvalidateRafRef.current);
          dragInvalidateRafRef.current = null;
        }
        const finalTransform = readTransform();
        if (finalTransform) setTransform(viewportId, finalTransform);
        setLiveClippingDragObject(viewportId, null);
        endLiveClippingDrag(viewportId);
        // Debug: verify final commit path and ending transform snapshot.
        // eslint-disable-next-line no-console
        // console.log('[gizmo] drag end', { viewportId, finalTransform });
        invalidate();
        if (controls && typeof controls === 'object' && 'enabled' in controls) {
          controls.enabled = true;
        }
      }}
      onObjectChange={() => {
        if (!isDraggingRef.current) return;
        const next = readTransform();
        if (!next) return;
        updateLiveClippingTransform(viewportId, next);
        invalidate();
      }}
    >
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
      </group>
    </TransformControls>
  );
}


