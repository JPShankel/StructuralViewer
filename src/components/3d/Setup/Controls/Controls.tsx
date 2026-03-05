import { OrbitControls } from '@react-three/drei';
<<<<<<< HEAD
import { useClippingBoxStore } from '@/stores/clipping-box-store';

export default function Controls({ viewportId }: { viewportId: string }) {
  // Orbit controls are declaratively disabled while a gizmo drag is active.
  const isGizmoDragging = useClippingBoxStore((s) => s.isGizmoDraggingByViewportId[viewportId] ?? false);
  return (
    <>
      <OrbitControls makeDefault enabled={!isGizmoDragging} />
=======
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
>>>>>>> main
    </>
  );
}
