import { PerspectiveCamera } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { PerspectiveCamera as ThreePerspectiveCamera } from 'three';
import { useViewportRuntimeStore } from '@/stores/viewport-runtime-store';

export default function ViewportCamera({ viewportId }: { viewportId: string }) {
  const cameraRef = useRef<ThreePerspectiveCamera | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  const setViewportCamera = useViewportRuntimeStore((s) => s.setViewportCamera);

  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera) return;

    // With frameloop="demand", a new/split viewport can render one frame
    // before this camera is fully settled as the active default for the View.
    // Trigger an immediate redraw and one next-frame redraw so the first
    // visible frame uses the correct camera/projection state.
    camera.updateProjectionMatrix();
    invalidate();
    const raf = requestAnimationFrame(() => invalidate());
    return () => cancelAnimationFrame(raf);
  }, [invalidate]);

  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera) return;
    setViewportCamera(viewportId, camera);
    return () => {
      setViewportCamera(viewportId, null);
    };
  }, [setViewportCamera, viewportId]);

  return (
    <>
      <PerspectiveCamera
        ref={cameraRef}
        makeDefault
        position={[141.85533457070193, -200.77208691137395, 88.02280565277437]}
        near={0.1}
        far={1000}
        name="viewport-camera"
      />
    </>
  );
}
