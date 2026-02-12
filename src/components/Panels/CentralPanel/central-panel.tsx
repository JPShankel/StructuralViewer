import React, { useMemo } from 'react';
import { PanelWorkspace } from '@/components/PanelSystem';
import { ActivePanelProvider } from '@/contexts/ActivePanelContext';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

export function CentralPanel({
  rightSidebarOpen: _rightSidebarOpen,
  onToggleRightSidebar: _onToggleRightSidebar,
}: {
  rightSidebarOpen: boolean;
  onToggleRightSidebar?: () => void;
}) {
  const styles = useMemo(() => ({
    root: { height: '100%', display: 'flex', flexDirection: 'column' } as React.CSSProperties,
    viewport: {
      flex: '1 1 auto',
      minHeight: 0,
      position: 'relative',
      background: sidebarTheme.viewportBackground,
    } as React.CSSProperties,
    panelHost: {
      position: 'absolute',
      inset: 0,
    } as React.CSSProperties,
  }), []);

  return (
    <section style={styles.root} aria-label="Central panel">
      <div style={styles.viewport}>
        <div style={styles.panelHost}>
          <ActivePanelProvider>
            <PanelWorkspace />
          </ActivePanelProvider>
        </div>
      </div>
    </section>
  );
}


