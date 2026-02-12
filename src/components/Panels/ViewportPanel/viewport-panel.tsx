import React, { useMemo } from 'react';
import type { PanelId } from '@/components/PanelSystem/workspace-types';
import { ViewportPanelProvider } from '@/contexts/ViewportPanelContext';
import { Viewer } from '../../3d/Viewer';

export function ViewportPanel({ viewportId, panelId }: { viewportId: string; panelId: PanelId }) {
  const styles = useMemo(() => {
    return {
      root: { width: '100%', height: '100%' } as React.CSSProperties,
    };
  }, []);

  return (
    <ViewportPanelProvider panelId={panelId} tabId={viewportId}>
      <div style={styles.root} id="root">
        <Viewer />
      </div>
    </ViewportPanelProvider>
  );
}


