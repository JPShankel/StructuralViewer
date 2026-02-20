/**
 * Viewport panel: full-size container for the 3D viewer.
 */
import React from 'react';

import ViewportScene from '@/components/3d/ViewportScene';

export function ViewportPanel({ viewportId }: { viewportId: string }) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }} id="viewport-panel-root">
      <ViewportScene viewportId={viewportId} />
    </div>
  );
}


