import React, { useMemo, useRef, useState } from 'react';
import { PanelWorkspace } from '@/components/PanelSystem';
import { WorkspaceCanvasHost } from '@/components/3d/WorkspaceCanvasHost';
import { WorkspaceClippingCanvasHost } from '@/components/3d/WorkspaceClippingCanvasHost';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';
import { useClippingBoxStore } from '@/stores/clipping-box-store';

export function CentralPanel({
  rightSidebarOpen: _rightSidebarOpen,
  onToggleRightSidebar: _onToggleRightSidebar,
}: {
  rightSidebarOpen: boolean;
  onToggleRightSidebar?: () => void;
}) {
  // Keep the existing central topbar for global actions (e.g. right sidebar toggle).
  // The workspace itself manages panel tabs/splits internally.
  useState(null);
  const viewportContainerRef = useRef<HTMLDivElement>(null!);
  const viewportEventSourceRef = useRef<HTMLDivElement>(null!);
  const clippingModeActive = useClippingBoxStore((s) =>
    Object.values(s.boxesByViewportId).some((box) => !!box?.enabled)
  );

  const styles = useMemo(() => {
    const border = '1px solid rgba(255,255,255,0.08)';
    const muted = 'rgba(231,234,243,0.72)';
    return {
      root: { height: '100%', display: 'flex', flexDirection: 'column' } as React.CSSProperties,
      topbar: {
        height: 44,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '0 12px',
        borderBottom: border,
        background: 'rgba(255,255,255,0.02)',
      } as React.CSSProperties,
      title: { fontSize: 13, fontWeight: 650 } as React.CSSProperties,
      actions: { display: 'flex', gap: 8, alignItems: 'center' } as React.CSSProperties,
      button: {
        height: 28,
        padding: '0 10px',
        borderRadius: 8,
        border,
        background: 'transparent',
        color: muted,
        cursor: 'pointer',
      } as React.CSSProperties,
      viewport: {
        flex: '1 1 auto',
        minHeight: 0,
        position: 'relative',
        background: sidebarTheme.viewportBackground,
      } as React.CSSProperties,
      viewportEventLayer: {
        position: 'absolute',
        inset: 0,
      } as React.CSSProperties,
      panelHost: {
        position: 'absolute',
        inset: 0,
      } as React.CSSProperties,
      muted: { color: muted, fontSize: 12, lineHeight: 1.5 } as React.CSSProperties,
    };
  }, []);

  return (
    <section style={styles.root} aria-label="Central panel">
      <div style={styles.topbar}>
        <div style={styles.title}>Workspace</div>
        <div style={styles.actions}>
          {_onToggleRightSidebar && (
            <button style={styles.button} onClick={_onToggleRightSidebar}>
              {_rightSidebarOpen ? 'Hide' : 'Show'} details
            </button>
          )}
        </div>
      </div>

      <div style={styles.viewport} ref={viewportContainerRef} id="viewport-container">
        <div style={styles.viewportEventLayer} ref={viewportEventSourceRef} id="viewport-event-layer">
          {clippingModeActive ? (
            <WorkspaceClippingCanvasHost eventSource={viewportEventSourceRef} />
          ) : (
            <WorkspaceCanvasHost eventSource={viewportEventSourceRef} />
          )}
          <div style={styles.panelHost} id="panel-workspace-host">
            <PanelWorkspace />
          </div>
        </div>
      </div>
    </section>
  );
}


