import { leftSidebarSectionTitle, leftSidebarHelp } from '../Shared/sidebar-styles';

/**
 * Loading placeholder shown inside Suspense while a lazy tab is loading.
 */
export function TabLoadingPlaceholder() {
  return (
    <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={leftSidebarSectionTitle}>Loading…</div>
      <div style={leftSidebarHelp}>Loading tab content.</div>
    </div>
  );
}
