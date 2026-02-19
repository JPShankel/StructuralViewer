/**
 * Right sidebar: details panel with Inspector and Insights tabs.
 *
 * Styling: right-sidebar.module.css with theme vars (--ls-*) set on root.
 */

import React, { useMemo, useState } from 'react';
import { ViewerInspectorPanel } from './viewer-inspector-panel';
import { sidebarTheme, leftSidebarBorder } from '@/components/Sidebars/Shared/sidebar-styles';
import styles from './right-sidebar.module.css';

type RightTab = 'inspector' | 'insights';

export function RightSidebar({ onClose }: { onClose?: () => void }) {
  const [tab, setTab] = useState<RightTab>('inspector');

  const themeVars = useMemo(
    () =>
      ({
        '--ls-bg': sidebarTheme.background,
        '--ls-fg': sidebarTheme.foreground,
        '--ls-muted-fg': sidebarTheme.mutedForeground,
        '--ls-border': leftSidebarBorder,
        '--ls-border-strong': `1px solid ${sidebarTheme.borderStrong}`,
        '--ls-radius': `${sidebarTheme.radius}px`,
        '--ls-accent-soft': sidebarTheme.accentSoft,
        '--ls-accent': sidebarTheme.accent,
        '--ls-accent-hover': sidebarTheme.accentHover,
        '--ls-primary': sidebarTheme.primary,
        '--ls-app-bg': sidebarTheme.appBackground,
        '--ls-destructive': sidebarTheme.destructive,
      }) as React.CSSProperties,
    []
  );

  return (
    <aside className={styles.root} style={themeVars} aria-label="Right sidebar">
      <div className={styles.panel}>
        <div className={styles.header}>
          <div className={styles.headerTitle}>Details</div>
          {onClose && (
            <button className={styles.closeButton} onClick={onClose} aria-label="Close right sidebar">
              Close
            </button>
          )}
        </div>

        <div className={styles.tabs}>
          <button
            type="button"
            className={`${styles.tab} ${tab === 'inspector' ? styles.tabActive : ''}`.trim()}
            onClick={() => setTab('inspector')}
          >
            Inspector
          </button>
          <button
            type="button"
            className={`${styles.tab} ${tab === 'insights' ? styles.tabActive : ''}`.trim()}
            onClick={() => setTab('insights')}
          >
            Insights
          </button>
        </div>

        <div className={styles.body}>
          {tab === 'inspector' ? (
            <ViewerInspectorPanel />
          ) : (
            <>
              <div className={styles.sectionTitle}>Insights</div>
              <div className={styles.help}>Placeholder for analysis and results.</div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
