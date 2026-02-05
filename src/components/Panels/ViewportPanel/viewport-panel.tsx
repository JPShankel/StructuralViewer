import React, { useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { getViewportCamera } from '@/stores/viewport-camera-store';
import { EcsGeometryVisualizer } from '@/visualizers/GeometryVisualizer/ecs-geometry-visualizer';
import { useSelectionStore } from '@/contexts/SelectionContext';

function CameraAspectSync({ camera }: { camera: THREE.PerspectiveCamera }) {
  const { size, invalidate } = useThree();

  // When a viewport is newly tiled/moved, the canvas can mount with a temporary
  // 0x0 or stale size. Force the camera's projection to match the real canvas size.
  React.useEffect(() => {
    if (size.width <= 0 || size.height <= 0) return;
    const nextAspect = size.width / size.height;
    if (!Number.isFinite(nextAspect)) return;
    if (camera.aspect === nextAspect) return;
    camera.aspect = nextAspect;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, size.height, size.width]);

  return null;
}

function ThreeDevtoolsObserver() {
  const { scene, gl } = useThree();

  useFrame(() => {
    // Register with Three.js DevTools (Chrome extension)
    if (typeof (globalThis as typeof globalThis & { __THREE_DEVTOOLS__?: EventTarget }).__THREE_DEVTOOLS__ === 'undefined') {
      return;
    }

    const devtools = (globalThis as typeof globalThis & { __THREE_DEVTOOLS__?: EventTarget }).__THREE_DEVTOOLS__;
    devtools?.dispatchEvent(new CustomEvent('observe', { detail: scene }));
    devtools?.dispatchEvent(new CustomEvent('observe', { detail: gl }));
  });

  return null;
}

// Placeholder demo object removed once ECS geometry visualizer is wired.

export function ViewportPanel({ viewportId }: { viewportId: string }) {
  const styles = useMemo(() => {
    return {
      root: { width: '100%', height: '100%' } as React.CSSProperties,
      overlay: {
        position: 'absolute' as const,
        top: 10,
        left: 10,
        padding: '6px 10px',
        borderRadius: 10,
        background: 'rgba(15, 22, 37, 0.75)',
        border: '1px solid rgba(255,255,255,0.08)',
        color: 'rgba(231,234,243,0.85)',
        fontSize: 12,
        backdropFilter: 'blur(6px)',
        userSelect: 'none' as const,
        pointerEvents: 'none' as const,
      },
      canvasWrap: { width: '100%', height: '100%', position: 'relative' as const } as React.CSSProperties,
    };
  }, []);

  const camera = useMemo(() => getViewportCamera(viewportId), [viewportId]);
  const clearSelected = useSelectionStore((s) => s.clearSelected);
  const setHovered = useSelectionStore((s) => s.setHovered);

  return (
    <div style={styles.root}>
      <div style={styles.canvasWrap} onPointerLeave={() => setHovered(null)}>
        <Canvas
          shadows
          camera={camera}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onPointerMissed={(e) => {
            // Clear selection when clicking empty space (left click only).
            if (e.type === 'click' && (e as unknown as { button?: number }).button === 0) {
              clearSelected();
              setHovered(null);
            }
          }}
        >
          <CameraAspectSync camera={camera} />
          <ThreeDevtoolsObserver />
          <color attach="background" args={['#0b0f17']} />
          <ambientLight intensity={0.55} />
          <directionalLight
            intensity={1.15}
            position={[4, 6, 2]}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />

          <Grid
            infiniteGrid
            sectionSize={1}
            sectionColor="#233047"
            cellSize={0.2}
            cellColor="#141c2d"
            fadeDistance={28}
            fadeStrength={1}
            // drei's Grid is XZ (Y-up). Rotate so it lies on XY (Z-up).
            rotation={[Math.PI / 2, 0, 0]}
            position={[0, 0, 0.001]}
            renderOrder={2}
          />

          <EcsGeometryVisualizer />

          {/* Shadow catcher plane on XY at z=0 (Z-up). */}
          <mesh receiveShadow position={[0, 0, -0.001]} renderOrder={0}>
            <planeGeometry args={[200, 200]} />
            <shadowMaterial opacity={0.25} depthWrite={false} />
          </mesh>

          <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
        </Canvas>

        <div style={styles.overlay}>Viewport panel (R3F): orbit + grid</div>
      </div>
    </div>
  );
}


