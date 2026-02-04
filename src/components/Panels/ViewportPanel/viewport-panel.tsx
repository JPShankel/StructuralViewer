import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { getViewportCamera } from '@/stores/viewport-camera-store';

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

function SpinningBox() {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    mesh.rotation.y += delta * 0.8;
    mesh.rotation.x += delta * 0.35;
  });

  return (
    <mesh ref={meshRef} castShadow position={[0, 0.5, 0]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#6ea8ff" roughness={0.35} metalness={0.05} />
    </mesh>
  );
}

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

  return (
    <div style={styles.root}>
      <div style={styles.canvasWrap}>
        <Canvas
          shadows
          camera={camera}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <CameraAspectSync camera={camera} />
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
          />

          <SpinningBox />

          <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[200, 200]} />
            <shadowMaterial opacity={0.25} />
          </mesh>

          <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
        </Canvas>

        <div style={styles.overlay}>Viewport panel (R3F): orbit + grid + spinning cube</div>
      </div>
    </div>
  );
}


