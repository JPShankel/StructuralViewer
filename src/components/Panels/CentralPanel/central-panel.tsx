import React, { useMemo, useRef, useState } from 'react';
import { PanelWorkspace } from '@/components/PanelSystem';
import { WorkspaceCanvasHost } from '@/components/3d/workspace-canvas-host';
import { Leva } from 'leva';

export function CentralPanel({
  rightSidebarOpen,
  onToggleRightSidebar,
}: {
  rightSidebarOpen: boolean;
  onToggleRightSidebar?: () => void;
}) {
  // Keep the existing central topbar for global actions (e.g. right sidebar toggle).
  // The workspace itself manages panel tabs/splits internally.
  useState(null);
  const viewportContainerRef = useRef<HTMLDivElement>(null!);
  const viewportEventSourceRef = useRef<HTMLDivElement>(null!);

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
        background: '#0b0f17',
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
          {onToggleRightSidebar && (
            <button style={styles.button} onClick={onToggleRightSidebar}>
              {rightSidebarOpen ? 'Hide' : 'Show'} details
            </button>
          )}
        </div>
      </div>

      <div style={styles.viewport} ref={viewportContainerRef} id="viewport-container">
        <Leva
          collapsed={true}
          oneLineLabels={false}
          flat={true}
          theme={{
            sizes: {
              titleBarHeight: '28px',
            },
            fontSizes: {
              root: '10px',
            },
          }}
        />
        <div style={styles.viewportEventLayer} ref={viewportEventSourceRef} id="viewport-event-layer">
          <WorkspaceCanvasHost eventSource={viewportEventSourceRef} />
          <div style={styles.panelHost} id="panel-workspace-host">
            <PanelWorkspace />
          </div>
        </div>
        <div style={{ position: 'absolute', right: 10, bottom: 10, ...styles.muted }}>
          rightSidebarOpen: {String(rightSidebarOpen)}
        </div>
      </div>
    </section>
  );
}


