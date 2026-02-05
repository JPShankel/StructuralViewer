import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { TransformControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';

import { useClippingBoxStore, useGizmoKeyboardShortcuts } from '@/stores/clipping-box-store';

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
  const edges = useStableEdgesGeometry();

  // Register global keyboard shortcuts (uses reference counting to prevent duplicates)
  useGizmoKeyboardShortcuts();

  useEffect(() => {
    return () => {
      edges.dispose();
    };
  }, [edges]);

  const controls = useThree((s) => s.controls as any | undefined);

  const styles = useMemo(() => {
    return {
      lineColor: '#6ea8ff',
    };
  }, []);

  if (!box?.enabled) return null;

  return (
    <TransformControls
      mode={gizmoToolMode}
      onMouseDown={() => {
        if (controls && typeof controls === 'object' && 'enabled' in controls) {
          controls.enabled = false;
        }
      }}
      onMouseUp={() => {
        if (controls && typeof controls === 'object' && 'enabled' in controls) {
          controls.enabled = true;
        }
      }}
      onObjectChange={() => {
        const g = groupRef.current;
        if (!g) return;
        setTransform(viewportId, {
          position: [g.position.x, g.position.y, g.position.z],
          rotation: [g.rotation.x, g.rotation.y, g.rotation.z],
          size: [g.scale.x, g.scale.y, g.scale.z],
        });
      }}
    >
      <group ref={groupRef} position={box.position} rotation={box.rotation} scale={box.size} name="clipping-box">
        <lineSegments geometry={edges} frustumCulled={false} renderOrder={9999}>
          <lineBasicMaterial color={styles.lineColor} transparent opacity={0.95} depthTest={false} />
        </lineSegments>
      </group>
    </TransformControls>
  );
}


