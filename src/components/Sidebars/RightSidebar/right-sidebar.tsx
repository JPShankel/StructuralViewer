/**
 * Right sidebar: details panel with Inspector and Insights tabs.
 *
 * Styling system:
 * - Styles are inline (useMemo returning React.CSSProperties), using theme tokens from Shared/sidebar-styles (sidebarTheme). To change colors, spacing, or typography, edit the style objects in this file or the values in sidebar-styles.ts.
 * - For a layout closer to the left sidebar (CSS module + CSS vars), consider introducing a right-sidebar.module.css and applying theme as custom properties on the root, then using className for structure; left-sidebar is the reference.
 *
 * Adding a new tab:
 * 1. Add the tab id to the RightTab type.
 * 2. Add a tab button in the tabs div and a content branch in the body that renders your component when that tab is active.
 */

import React, { useMemo, useState } from 'react';
import { SelectedEntityInspector } from '@/components/Inspectors/SelectedEntityInspector/selected-entity-inspector';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-styles';

type RightTab = 'inspector' | 'insights';

export function RightSidebar({ onClose }: { onClose?: () => void }) {
  const [tab, setTab] = useState<RightTab>('inspector');

  const styles = useMemo(() => {
    const border = `1px solid ${sidebarTheme.borderSubtle}`;
    return {
      root: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: sidebarTheme.background,
        color: sidebarTheme.foreground,
      } as React.CSSProperties,
      panel: {
        flex: '1 1 auto',
        display: 'flex',
        flexDirection: 'column',
        border: `1px dashed ${sidebarTheme.borderStrong}`,
        borderRadius: sidebarTheme.radius,
        overflow: 'hidden',
      } as React.CSSProperties,
      header: {
        padding: '8px 10px 6px',
        borderBottom: border,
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
      close: {
        height: 24,
        padding: '0 8px',
        borderRadius: 6,
        border,
        background: 'transparent',
        color: sidebarTheme.mutedForeground,
        cursor: 'pointer',
        fontSize: 10,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: 0.8,
      } as React.CSSProperties,
      tabs: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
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
      body: { flex: '1 1 auto', minHeight: 0, padding: 12, overflow: 'auto' } as React.CSSProperties,
      sectionTitle: {
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        color: sidebarTheme.mutedForeground,
        marginBottom: 8,
      } as React.CSSProperties,
      help: { fontSize: 12, color: sidebarTheme.mutedForeground, lineHeight: 1.45 } as React.CSSProperties,
    };
  }, []);

  return (
    <aside style={styles.root} aria-label="Right sidebar">
      <div style={styles.panel}>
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
      </div>
    </aside>
  );
}


