import React, { useMemo, useState } from 'react';
import { SelectedEntityInspector } from '@/components/Inspectors/SelectedEntityInspector/selected-entity-inspector';

type RightTab = 'inspector' | 'insights';

export function RightSidebar({ onClose }: { onClose?: () => void }) {
  const [tab, setTab] = useState<RightTab>('inspector');

  const styles = useMemo(() => {
    const border = '1px solid rgba(255,255,255,0.08)';
    const muted = 'rgba(231,234,243,0.72)';
    return {
      root: { height: '100%', display: 'flex', flexDirection: 'column' } as React.CSSProperties,
      header: {
        padding: 12,
        borderBottom: border,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
      } as React.CSSProperties,
      title: { fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: muted } as React.CSSProperties,
      close: {
        height: 28,
        padding: '0 10px',
        borderRadius: 8,
        border,
        background: 'transparent',
        color: muted,
        cursor: 'pointer',
      } as React.CSSProperties,
      tabs: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: 8,
        padding: 12,
        borderBottom: border,
      } as React.CSSProperties,
      tab: (active: boolean) =>
        ({
          height: 32,
          borderRadius: 8,
          border,
          background: active ? 'rgba(255,255,255,0.10)' : 'transparent',
          color: active ? '#e7eaf3' : muted,
          cursor: 'pointer',
          fontSize: 12,
          userSelect: 'none',
        }) as React.CSSProperties,
      body: { flex: '1 1 auto', minHeight: 0, padding: 12, overflow: 'auto' } as React.CSSProperties,
      sectionTitle: { fontSize: 12, fontWeight: 650, marginBottom: 8 } as React.CSSProperties,
      help: { fontSize: 12, color: muted, lineHeight: 1.45 } as React.CSSProperties,
    };
  }, []);

  return (
    <aside style={styles.root} aria-label="Right sidebar">
      <div style={styles.header}>
        <div style={styles.title}>Details</div>
        {onClose && (
          <button style={styles.close} onClick={onClose} aria-label="Close right sidebar">
            Close
          </button>
        )}
      </div>

      <div style={styles.tabs}>
        <button style={styles.tab(tab === 'inspector')} onClick={() => setTab('inspector')}>
          Inspector
        </button>
        <button style={styles.tab(tab === 'insights')} onClick={() => setTab('insights')}>
          Insights
        </button>
      </div>

      <div style={styles.body}>
        {tab === 'inspector' ? (
          <SelectedEntityInspector />
        ) : (
          <>
            <div style={styles.sectionTitle}>Insights</div>
            <div style={styles.help}>Placeholder for analysis and results.</div>
          </>
        )}
      </div>
    </aside>
  );
}


