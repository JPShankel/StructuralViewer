import React, { useMemo, useState } from 'react';
import { PanelWorkspace } from '@/components/PanelSystem';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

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

  const styles = useMemo(() => {
    const border = `1px solid ${sidebarTheme.borderSubtle}`;
    const muted = sidebarTheme.mutedForeground;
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
        background: 'oklch(0.2223 0.0060 271.1393 / 0.2)',
      } as React.CSSProperties,
      title: { fontSize: 13, fontWeight: 650, color: sidebarTheme.foreground } as React.CSSProperties,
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

      <div style={styles.viewport}>
        <div style={styles.panelHost}>
          <PanelWorkspace />
        </div>
        <div style={{ position: 'absolute', right: 10, bottom: 10, ...styles.muted }}>
          rightSidebarOpen: {String(rightSidebarOpen)}
        </div>
      </div>
    </section>
  );
}


