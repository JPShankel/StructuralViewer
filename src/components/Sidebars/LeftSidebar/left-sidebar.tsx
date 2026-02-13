import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Layers,
  Network,
  Calculator,
  Workflow,
  Sparkles,
  Image,
  type LucideIcon,
} from 'lucide-react';
import { useEcsStore } from '@/contexts/ECSContext';
import { useViewOptionsStore } from '@/stores/view-options-store';
import { LayersTab } from './layers-tab';
import { ViewsTab } from './views-tab';
import { DesignTab } from './design-tab';
import { ComputeTab } from './compute-tab';
import { WorkflowsTab } from './workflows-tab';
import { GenerationTab } from './generation-tab';
import { RendersTab } from './renders-tab';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

type LeftTab = 'views' | 'layers' | 'design' | 'compute' | 'workflows' | 'generation' | 'renders';

const LEFT_TABS: { id: LeftTab; label: string; icon: LucideIcon }[] = [
  { id: 'views', label: 'Views', icon: View },
  { id: 'layers', label: 'Layers', icon: Layers },
  { id: 'design', label: 'Design', icon: Network },
  { id: 'compute', label: 'Compute', icon: Calculator },
  { id: 'workflows', label: 'Workflows', icon: Workflow },
  { id: 'generation', label: 'Generation', icon: Sparkles },
  { id: 'renders', label: 'Renders', icon: Image },
];

export interface LeftSidebarProps {
  variant?: 'standalone' | 'embedded';
  showHydrationControls?: boolean;
  /** When provided (e.g. by host app), renders as the Views tab content instead of the placeholder. */
  viewsTabContent?: React.ReactNode;
  /** When provided (e.g. by host app), renders as the Design tab content instead of the placeholder. */
  designTabContent?: React.ReactNode;
  /** When provided (e.g. by host app), renders as the Compute tab content instead of the placeholder. */
  computeTabContent?: React.ReactNode;
  /** When provided (e.g. by host app), renders as the Workflows tab content instead of the placeholder. */
  workflowsTabContent?: React.ReactNode;
  /** When provided (e.g. by host app), renders as the Generation tab content instead of the placeholder. */
  generationTabContent?: React.ReactNode;
  /** When provided (e.g. by host app), renders as the Renders tab content instead of the placeholder. */
  rendersTabContent?: React.ReactNode;
}

export function LeftSidebar({
  variant = 'standalone',
  showHydrationControls = true,
  viewsTabContent,
  designTabContent,
  computeTabContent,
  workflowsTabContent,
  generationTabContent,
  rendersTabContent,
}: LeftSidebarProps) {
  const [tab, setTab] = useState<LeftTab>('views');
  const [tooltipTab, setTooltipTab] = useState<LeftTab | null>(null);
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
    const contentBg = sidebarTheme.appBackground;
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
      titleRow: {
        padding: '8px 12px',
        flexShrink: 0,
      } as React.CSSProperties,
      title: {
        fontSize: 12,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        color: sidebarTheme.mutedForeground,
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
      headerTitle: {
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
      mainRow: {
        flex: 1,
        minHeight: 0,
        display: 'flex',
        padding: '0 4px 4px',
      } as React.CSSProperties,
      tabStrip: {
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        flexShrink: 0,
      } as React.CSSProperties,
      tab: (active: boolean) =>
        ({
          width: active ? 36 : 32,
          height: 32,
          borderRadius: '6px 0 0 6px',
          border,
          borderRight: active ? 'none' : border,
          background: active ? contentBg : 'transparent',
          color: active ? sidebarTheme.foreground : sidebarTheme.mutedForeground,
          cursor: 'pointer',
          userSelect: 'none',
          marginRight: active ? -1 : 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          position: active ? ('relative' as const) : undefined,
          zIndex: active ? 10 : undefined,
        }) as React.CSSProperties,
      tabWithTooltip: {
        position: 'relative' as const,
        flexShrink: 0,
      } as React.CSSProperties,
      tooltip: {
        position: 'absolute' as const,
        left: '100%',
        top: '50%',
        transform: 'translateY(-50%)',
        marginLeft: 8,
        padding: '6px 12px',
        fontSize: 12,
        background: sidebarTheme.foreground,
        color: sidebarTheme.background,
        borderRadius: 6,
        whiteSpace: 'nowrap' as const,
        pointerEvents: 'none' as const,
        zIndex: 50,
      } as React.CSSProperties,
      contentRow: {
        flex: '1 1 auto',
        minWidth: 0,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
      } as React.CSSProperties,
      contentPanel: {
        flex: '1 1 auto',
        minHeight: 0,
        background: contentBg,
        border,
        borderRadius: '0 6px 6px 0',
        marginLeft: -1,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      } as React.CSSProperties,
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
      {isEmbedded ? (
        <div style={styles.titleRow}>
          <h2 style={styles.title}>viewer</h2>
        </div>
      ) : (
        <div style={styles.header}>
          <div style={styles.headerTop}>
            <div style={styles.headerTitle}>Standalone</div>
            {showHydrationControls && (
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
      )}

      <div style={styles.mainRow}>
        <div style={styles.tabStrip} role="tablist" aria-label="Viewer tabs">
          {LEFT_TABS.map((t) => {
            const Icon = t.icon;
            const showTooltip = tooltipTab === t.id;
            return (
              <div
                key={t.id}
                style={styles.tabWithTooltip}
                onMouseEnter={() => setTooltipTab(t.id)}
                onMouseLeave={() => setTooltipTab(null)}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  aria-label={t.label}
                  title={t.label}
                  style={styles.tab(tab === t.id)}
                  onClick={() => setTab(t.id)}
                >
                  <Icon size={16} />
                </button>
                {showTooltip && (
                  <span style={styles.tooltip} role="tooltip">
                    {t.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <div style={styles.contentRow}>
          <div style={styles.contentPanel} role="tabpanel" aria-label={LEFT_TABS.find((t) => t.id === tab)?.label}>
            <div
              style={
                tab === 'views' ||
                tab === 'design' ||
                tab === 'compute' ||
                tab === 'workflows' ||
                tab === 'generation' ||
                tab === 'renders'
                  ? { ...styles.body, padding: 0 }
                  : styles.body
              }
            >
        {tab === 'layers' ? (
          <LayersTab />
        ) : tab === 'views' ? (
          viewsTabContent ?? <ViewsTab />
        ) : tab === 'design' ? (
          designTabContent ?? <DesignTab />
        ) : tab === 'compute' ? (
          computeTabContent ?? <ComputeTab />
        ) : tab === 'workflows' ? (
          workflowsTabContent ?? <WorkflowsTab />
        ) : tab === 'generation' ? (
          generationTabContent ?? <GenerationTab />
        ) : tab === 'renders' ? (
          rendersTabContent ?? <RendersTab />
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
          </div>
        </div>
      </div>
    </aside>
  );
}


