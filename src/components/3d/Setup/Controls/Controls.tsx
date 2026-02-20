import { OrbitControls } from '@react-three/drei';
import { useClippingBoxStore } from '@/stores/clipping-box-store';

export default function Controls({ viewportId }: { viewportId: string }) {
  // Orbit controls are declaratively disabled while a gizmo drag is active.
  const isGizmoDragging = useClippingBoxStore((s) => s.isGizmoDraggingByViewportId[viewportId] ?? false);
  return (
    <>
      <OrbitControls makeDefault enabled={!isGizmoDragging} />
    </>
  );
}
