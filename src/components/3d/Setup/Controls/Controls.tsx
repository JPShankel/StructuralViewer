import { OrbitControls } from '@react-three/drei';
import { useEffect, useRef } from 'react';
import type { OrbitControls as ThreeOrbitControls } from 'three-stdlib';
import { useViewportRuntimeStore } from '@/stores/viewport-runtime-store';

export default function Controls({ viewportId }: { viewportId: string }) {
  const controlsRef = useRef<ThreeOrbitControls | null>(null);
  const setViewportControls = useViewportRuntimeStore((s) => s.setViewportControls);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    setViewportControls(viewportId, controls);
    return () => {
      setViewportControls(viewportId, null);
    };
  }, [setViewportControls, viewportId]);

  return (
    <>
      <OrbitControls ref={controlsRef} makeDefault />
    </>
  );
}
