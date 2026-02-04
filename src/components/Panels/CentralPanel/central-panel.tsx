import React, { useMemo } from 'react';

export function CentralPanel({
  rightSidebarOpen,
  onToggleRightSidebar,
}: {
  rightSidebarOpen: boolean;
  onToggleRightSidebar?: () => void;
}) {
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
        display: 'grid',
        placeItems: 'center',
        background:
          'radial-gradient(1200px 800px at 50% 35%, rgba(72, 110, 255, 0.10), transparent 55%),' +
          'linear-gradient(180deg, rgba(255,255,255,0.02), transparent 35%)',
      } as React.CSSProperties,
      card: {
        width: 'min(720px, 92%)',
        border,
        borderRadius: 14,
        padding: 16,
        background: 'rgba(255,255,255,0.03)',
        backdropFilter: 'blur(6px)',
      } as React.CSSProperties,
      muted: { color: muted, fontSize: 12, lineHeight: 1.5 } as React.CSSProperties,
      mono: {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        fontSize: 12,
        color: 'rgba(231,234,243,0.85)',
      } as React.CSSProperties,
    };
  }, []);

  return (
    <section style={styles.root} aria-label="Central panel">
      <div style={styles.topbar}>
        <div style={styles.title}>Viewport</div>
        <div style={styles.actions}>
          {onToggleRightSidebar && (
            <button style={styles.button} onClick={onToggleRightSidebar}>
              {rightSidebarOpen ? 'Hide' : 'Show'} details
            </button>
          )}
        </div>
      </div>

      <div style={styles.viewport}>
        <div style={styles.card}>
          <div style={{ fontSize: 14, fontWeight: 650, marginBottom: 8 }}>3D canvas goes here</div>
          <div style={styles.muted}>
            This is the standalone shell’s central panel. Wire your Three.js renderer / R3F canvas into this area.
          </div>
          <div style={{ height: 12 }} />
          <div style={styles.mono}>
            rightSidebarOpen: {String(rightSidebarOpen)}
          </div>
        </div>
      </div>
    </section>
  );
}


