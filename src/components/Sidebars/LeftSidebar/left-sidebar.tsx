import React, { useMemo, useState } from 'react';
import { useEcsStore } from '@/contexts/ECSContext';
import { useViewOptionsStore } from '@/stores/view-options-store';
import { LayersTab } from './layers-tab';

type LeftTab = 'library' | 'layers' | 'views' | 'workflows';

export function LeftSidebar() {
  const [tab, setTab] = useState<LeftTab>('library');

  const ecsStatus = useEcsStore((s) => s.status);
  const ecsError = useEcsStore((s) => s.error);
  const activeProjectId = useEcsStore((s) => s.activeProjectId);
  const projectsCount = useEcsStore((s) => s.projects.length);
  const entityCountsByType = useEcsStore((s) => s.entityCountsByType);

  const physical = useViewOptionsStore((s) => s.physical);
  const analytical = useViewOptionsStore((s) => s.analytical);
  const setPhysical = useViewOptionsStore((s) => s.setPhysical);
  const setAnalytical = useViewOptionsStore((s) => s.setAnalytical);

  const styles = useMemo(() => {
    const border = '1px solid rgba(255,255,255,0.08)';
    const muted = 'rgba(231,234,243,0.72)';
    return {
      root: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      } as React.CSSProperties,
      header: {
        padding: '12px 12px 10px',
        borderBottom: border,
      } as React.CSSProperties,
      title: { fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: muted } as React.CSSProperties,
      brand: { fontSize: 14, marginTop: 6, fontWeight: 650 } as React.CSSProperties,
      tabs: {
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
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
      body: {
        flex: '1 1 auto',
        minHeight: 0,
        padding: 12,
        overflow: 'auto',
      } as React.CSSProperties,
      sectionTitle: { fontSize: 12, fontWeight: 650, marginBottom: 8 } as React.CSSProperties,
      help: { fontSize: 12, color: muted, lineHeight: 1.45 } as React.CSSProperties,
      kv: { fontSize: 12, color: muted, lineHeight: 1.5 } as React.CSSProperties,
      checkboxRow: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginTop: 8,
      } as React.CSSProperties,
      checkbox: {
        width: 14,
        height: 14,
        accentColor: '#6ea8ff',
      } as React.CSSProperties,
      pill: {
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 999,
        border,
        background: 'rgba(255,255,255,0.06)',
        fontSize: 11,
        color: muted,
        marginRight: 6,
        marginBottom: 6,
      } as React.CSSProperties,
    };
  }, []);

  return (
    <aside style={styles.root} aria-label="Left sidebar">
      <div style={styles.header}>
        <div style={styles.title}>Standalone</div>
        <div style={styles.brand}>Hedral Viewer</div>
      </div>

      <div style={styles.tabs}>
        <button style={styles.tab(tab === 'library')} onClick={() => setTab('library')}>
          Library
        </button>
        <button style={styles.tab(tab === 'layers')} onClick={() => setTab('layers')}>
          Layers
        </button>
        <button style={styles.tab(tab === 'views')} onClick={() => setTab('views')}>
          Views
        </button>
        <button style={styles.tab(tab === 'workflows')} onClick={() => setTab('workflows')}>
          Workflows
        </button>
      </div>

      <div style={styles.body}>
        {tab === 'layers' ? (
          <LayersTab />
        ) : (
          <>
            <div style={styles.sectionTitle}>Left sidebar • {tab}</div>
            <div style={styles.help}>
              This is the standalone shell scaffold (ported from the prior UI’s 3-column structure). The Layers tab
              now implements a real visibility tree; other tabs are still placeholders.
            </div>

            <div style={{ height: 12 }} />

            <div style={styles.sectionTitle}>ECS ingestion</div>
            <div style={styles.kv}>status: {ecsStatus}</div>
            <div style={styles.kv}>projects: {projectsCount}</div>
            <div style={styles.kv}>activeProjectId: {activeProjectId ? activeProjectId.slice(0, 8) : '(none)'}</div>
            {ecsError && <div style={{ ...styles.kv, color: '#ff8a8a' }}>error: {ecsError}</div>}
            <div style={{ height: 10 }} />

            <div style={styles.sectionTitle}>Geometry</div>
            <label style={styles.checkboxRow}>
              <input
                style={styles.checkbox}
                type="checkbox"
                checked={physical}
                onChange={(e) => setPhysical(e.target.checked)}
              />
              <span style={styles.kv}>Physical</span>
            </label>
            <label style={styles.checkboxRow}>
              <input
                style={styles.checkbox}
                type="checkbox"
                checked={analytical}
                onChange={(e) => setAnalytical(e.target.checked)}
              />
              <span style={styles.kv}>Analytical</span>
            </label>

            <div style={{ height: 10 }} />

            <div style={styles.kv}>
              {Object.keys(entityCountsByType)
                .sort()
                .map((k) => (
                  <span key={k} style={styles.pill}>
                    {k}: {entityCountsByType[k]}
                  </span>
                ))}
            </div>

            <div style={{ height: 12 }} />

            <div>
              <span style={styles.pill}>Drag/drop</span>
              <span style={styles.pill}>Search</span>
              <span style={styles.pill}>Filters</span>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}


