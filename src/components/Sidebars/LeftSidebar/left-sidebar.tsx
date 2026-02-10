import React, { useMemo, useRef, useState } from 'react';
import { useEcsStore } from '@/contexts/ECSContext';
import { useViewOptionsStore } from '@/stores/view-options-store';
import { LayersTab } from './layers-tab';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

type LeftTab = 'library' | 'layers' | 'views' | 'workflows';

export interface LeftSidebarProps {
  variant?: 'standalone' | 'embedded';
  showHydrationControls?: boolean;
}

export function LeftSidebar({
  variant = 'standalone',
  showHydrationControls = true,
}: LeftSidebarProps) {
  const [tab, setTab] = useState<LeftTab>('library');
  const isEmbedded = variant === 'embedded';

  const ecsStatus = useEcsStore((s) => s.status);
  const ecsError = useEcsStore((s) => s.error);
  const activeProjectId = useEcsStore((s) => s.activeProjectId);
  const projectsCount = useEcsStore((s) => s.projects.length);
  const entityCountsByType = useEcsStore((s) => s.entityCountsByType);
  const hydrateFromFile = useEcsStore((s) => s.hydrateFromFile);
  const hydrateFromAssetDb = useEcsStore((s) => s.hydrateFromAssetDb);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const physical = useViewOptionsStore((s) => s.physical);
  const analytical = useViewOptionsStore((s) => s.analytical);
  const setPhysical = useViewOptionsStore((s) => s.setPhysical);
  const setAnalytical = useViewOptionsStore((s) => s.setAnalytical);

  const styles = useMemo(() => {
    const border = `1px solid ${sidebarTheme.borderSubtle}`;
    return {
      root: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: sidebarTheme.background,
        color: sidebarTheme.foreground,
        borderRadius: sidebarTheme.radius,
        overflow: 'hidden',
      } as React.CSSProperties,
      header: {
        padding: '8px 12px 6px',
        borderBottom: border,
      } as React.CSSProperties,
      headerTop: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
      } as React.CSSProperties,
      title: {
        fontSize: 10,
        letterSpacing: 1.4,
        textTransform: 'uppercase',
        color: sidebarTheme.mutedForeground,
      } as React.CSSProperties,
      brand: { fontSize: 14, marginTop: 4, fontWeight: 600 } as React.CSSProperties,
      headerButton: {
        height: 24,
        padding: '0 10px',
        borderRadius: 6,
        border,
        background: sidebarTheme.accentSoft,
        color: sidebarTheme.foreground,
        cursor: 'pointer',
        fontSize: 10,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: 1.1,
        userSelect: 'none',
      } as React.CSSProperties,
      headerButtons: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      } as React.CSSProperties,
      tabs: {
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        gap: 6,
        padding: 8,
        borderBottom: border,
      } as React.CSSProperties,
      tab: (active: boolean) =>
        ({
          height: 24,
          borderRadius: 6,
          border,
          background: active ? sidebarTheme.accentSoft : 'transparent',
          color: active ? sidebarTheme.foreground : sidebarTheme.mutedForeground,
          cursor: 'pointer',
          fontSize: 10,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: 1.2,
          userSelect: 'none',
        }) as React.CSSProperties,
      body: {
        flex: '1 1 auto',
        minHeight: 0,
        padding: 12,
        overflow: 'auto',
      } as React.CSSProperties,
      sectionTitle: {
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        color: sidebarTheme.mutedForeground,
        marginBottom: 8,
      } as React.CSSProperties,
      help: { fontSize: 12, color: sidebarTheme.mutedForeground, lineHeight: 1.45 } as React.CSSProperties,
      kv: { fontSize: 12, color: sidebarTheme.mutedForeground, lineHeight: 1.5 } as React.CSSProperties,
      checkboxRow: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginTop: 8,
      } as React.CSSProperties,
      checkbox: {
        width: 14,
        height: 14,
        accentColor: sidebarTheme.primary,
      } as React.CSSProperties,
      pill: {
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 999,
        border,
        background: sidebarTheme.accent,
        fontSize: 11,
        color: sidebarTheme.mutedForeground,
        marginRight: 6,
        marginBottom: 6,
      } as React.CSSProperties,
    };
  }, []);

  return (
    <aside style={styles.root} aria-label="Left sidebar">
      <div style={styles.header}>
        <div style={styles.headerTop}>
          <div style={styles.title}>{isEmbedded ? 'Viewer' : 'Standalone'}</div>
          {showHydrationControls && !isEmbedded && (
            <>
              <div style={styles.headerButtons}>
                <button
                  style={styles.headerButton}
                  onClick={() => void hydrateFromAssetDb()}
                  disabled={ecsStatus === 'loading'}
                >
                  Default DB
                </button>
                <button
                  style={styles.headerButton}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={ecsStatus === 'loading'}
                >
                  Load DB
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".db"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void hydrateFromFile(file);
                  e.currentTarget.value = '';
                }}
              />
            </>
          )}
        </div>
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


