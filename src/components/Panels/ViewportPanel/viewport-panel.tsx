/**
 * Viewport panel: full-size container for the 3D viewer.
 */

import ViewportScene from '@/components/3d/ViewportScene';
import { ViewCubeOverlay } from '@/components/3d/Setup/ViewCubeOverlay';
import { useViewportRuntimeStore } from '@/stores/viewport-runtime-store';

export function ViewportPanel({ viewportId }: { viewportId: string }) {
  const camera = useViewportRuntimeStore((s) => s.runtimeByViewportId[viewportId]?.camera ?? null);
  const controls = useViewportRuntimeStore((s) => s.runtimeByViewportId[viewportId]?.controls ?? null);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }} id="viewport-panel-root">
      <ViewportScene viewportId={viewportId} />
      <ViewCubeOverlay camera={camera} controls={controls} />
    </div>
  );
}


