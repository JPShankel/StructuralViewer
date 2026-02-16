import { Plus } from 'lucide-react';
import { leftSidebarWebModeNote } from '../Shared/left-sidebar-styles';
import styles from './left-sidebar.module.css';

/**
 * Built-in Renders tab for the left sidebar (web / standalone mode).
 * Matches the full Renders tab UI presentation; generative render creation
 * and list are stubbed (unavailable without host app and render API).
 */
export function RendersTab() {
  return (
    <div className={styles.rendersRoot}>
      <div style={leftSidebarWebModeNote}>
        Web mode: generative renders run in the host app.
      </div>

      {/* Header - matches GenerativeRenderTab */}
      <div className={styles.rendersHeader}>
        <span className={styles.rendersHeaderTitle}>Renders</span>
        <div className={styles.rendersHeaderSpacer} />
        <button
          type="button"
          className={styles.rendersAddButton}
          disabled
          title="Create new render (available in host app)"
          aria-label="Create new render"
        >
          <Plus size={16} />
        </button>
      </div>

      {/* List area - empty state */}
      <div className={styles.rendersListArea}>
        <div className={styles.rendersEmptyState}>
          No renders yet. Click the + button to generate your first render.
        </div>
      </div>
    </div>
  );
}
