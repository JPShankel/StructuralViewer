/**
 * Left sidebar with tabbed content (Views, Layers, Design, etc.).
 *
 * Styling system:
 * - Layout/structure: Shared/sidebar.module.css. Classes (styles.root, styles.tabStrip, styles.contentPanel, etc.) define the sidebar shell. Modify that file to change layout, spacing, or add new structural classes.
 * - Theme tokens: Shared/sidebar-styles.ts exports sidebarTheme and helpers (leftSidebarSectionTitle, leftSidebarKv, etc.). Left sidebar injects theme as CSS vars (--ls-bg, --ls-fg, etc.) on the root; sidebar.module.css uses var(--ls-*). To change colors/radius/fonts, edit sidebarTheme and the exported style objects in sidebar-styles.ts.
 * - Tab content that needs shared look can use the same CSS vars or import leftSidebar* from sidebar-styles for inline style objects.
 *
 * Adding a new tab:
 * 1. Add the tab id to the LeftTab type and an entry to LEFT_TABS (id, label, icon).
 * 2. Add an optional content prop (e.g. myTabContent?: React.ReactNode) to LeftSidebarProps and a branch in the content switch below that renders your component or the placeholder.
 * 3. If the tab body should have no padding (like Views/Design), add it to the condition that applies styles.bodyNoPadding.
 */

import React, { lazy, Suspense, useMemo, useRef, useState } from 'react';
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
import { TabContentErrorBoundary } from './left-sidebar-error-boundary';
import {
  sidebarTheme,
  leftSidebarBorder,
  leftSidebarBorderStrong,
  leftSidebarSectionTitle,
  leftSidebarHelp,
  leftSidebarKv,
  leftSidebarPill,
} from '../Shared/sidebar-styles';
import styles from '../Shared/sidebar.module.css';

const LayersTab = lazy(() => import('./layers-tab'));
const ViewsTab = lazy(() => import('./views-tab'));
const DesignTab = lazy(() => import('./design-tab'));
const ComputeTab = lazy(() => import('./compute-tab'));
const WorkflowsTab = lazy(() => import('./workflows-tab'));
const GenerationTab = lazy(() => import('./generation-tab'));
const RendersTab = lazy(() => import('./renders-tab'));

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

  const themeVars = useMemo(
    () =>
      ({
        '--ls-bg': sidebarTheme.background,
        '--ls-fg': sidebarTheme.foreground,
        '--ls-muted-fg': sidebarTheme.mutedForeground,
        '--ls-border': leftSidebarBorder,
        '--ls-border-strong': leftSidebarBorderStrong,
        '--ls-border-strong-color': sidebarTheme.borderStrong,
        '--ls-radius': `${sidebarTheme.radius}px`,
        '--ls-accent-soft': sidebarTheme.accentSoft,
        '--ls-accent-softer': sidebarTheme.accentSofter,
        '--ls-accent': sidebarTheme.accent,
        '--ls-accent-hover': sidebarTheme.accentHover,
        '--ls-primary': sidebarTheme.primary,
        '--ls-selected-row-bg': sidebarTheme.selectedRowBackground,
        '--ls-app-bg': sidebarTheme.appBackground,
        '--ls-destructive': sidebarTheme.destructive,
      }) as React.CSSProperties,
    []
  );

  return (
    <aside className={styles.root} style={themeVars} aria-label="Left sidebar">
      {isEmbedded ? (
        <div className={styles.titleRow}>
          <h2 className={styles.title}>viewer</h2>
        </div>
      ) : (
        <div className={styles.header}>
          <div className={styles.headerTop}>
            <div className={styles.headerTitle}>Standalone</div>
            {showHydrationControls && (
              <>
                <div className={styles.headerButtons}>
                  <button
                    type="button"
                    className={styles.headerButton}
                    onClick={() => void hydrateFromAssetDb()}
                    disabled={ecsStatus === 'loading'}
                  >
                    Default DB
                  </button>
                  <button
                    type="button"
                    className={styles.headerButton}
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
          <div className={styles.brand}>Hedral Viewer</div>
        </div>
      )}

      <div className={styles.mainRow}>
        <div className={styles.tabStrip} role="tablist" aria-label="Viewer tabs">
          {LEFT_TABS.map((t) => {
            const Icon = t.icon;
            const showTooltip = tooltipTab === t.id;
            const isActive = tab === t.id;
            return (
              <div
                key={t.id}
                className={styles.tabWithTooltip}
                onMouseEnter={() => setTooltipTab(t.id)}
                onMouseLeave={() => setTooltipTab(null)}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={t.label}
                  title={t.label}
                  className={`${styles.tab} ${isActive ? styles.tabActive : ''}`.trim()}
                  onClick={() => setTab(t.id)}
                >
                  <Icon size={16} />
                </button>
                {showTooltip && (
                  <span className={styles.tooltip} role="tooltip">
                    {t.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <div className={styles.contentRow}>
          <div className={styles.contentPanel} role="tabpanel" aria-label={LEFT_TABS.find((t) => t.id === tab)?.label}>
            <div
              className={`${styles.body} ${
                tab === 'views' ||
                tab === 'design' ||
                tab === 'compute' ||
                tab === 'workflows' ||
                tab === 'generation' ||
                tab === 'renders'
                  ? styles.bodyNoPadding
                  : tab === 'layers'
                    ? styles.bodyLayersTab
                    : ''
              }`.trim()}
            >
        <TabContentErrorBoundary tabLabel={LEFT_TABS.find((t) => t.id === tab)?.label ?? tab}>
          <Suspense
            fallback={
              <div className={styles.tabLoadingFallback}>
                <div className={styles.title}>Loading…</div>
                <div className={styles.tabLoadingFallbackHelp}>Loading tab content.</div>
              </div>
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
            <div style={leftSidebarSectionTitle}>Left sidebar • {tab}</div>
            <div style={leftSidebarHelp}>
              This is the standalone shell scaffold (ported from the prior UI’s 3-column structure). The Layers tab
              now implements a real visibility tree; other tabs are still placeholders.
            </div>

            <div style={{ height: 12 }} />

            <div style={leftSidebarSectionTitle}>ECS ingestion</div>
            <div style={leftSidebarKv}>status: {ecsStatus}</div>
            <div style={leftSidebarKv}>projects: {projectsCount}</div>
            <div style={leftSidebarKv}>activeProjectId: {activeProjectId ? activeProjectId.slice(0, 8) : '(none)'}</div>
            {ecsError && <div style={{ ...leftSidebarKv, color: '#ff8a8a' }}>error: {ecsError}</div>}
            <div style={{ height: 10 }} />

            <div style={leftSidebarKv}>
              {Object.keys(entityCountsByType)
                .sort()
                .map((k) => (
                  <span key={k} style={leftSidebarPill}>
                    {k}: {entityCountsByType[k]}
                  </span>
                ))}
            </div>

            <div style={{ height: 12 }} />

            <div>
              <span style={leftSidebarPill}>Drag/drop</span>
              <span style={leftSidebarPill}>Search</span>
              <span style={leftSidebarPill}>Filters</span>
            </div>
          </>
            )}
          </Suspense>
        </TabContentErrorBoundary>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}


