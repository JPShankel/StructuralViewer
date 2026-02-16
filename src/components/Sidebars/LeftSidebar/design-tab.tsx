import { useState } from 'react';
import {
  Play,
  Sparkles,
  Ruler,
  FileText,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  leftSidebarSectionTitle,
  leftSidebarLabelTiny,
  leftSidebarButtonPrimary,
  leftSidebarButtonSecondary,
  leftSidebarButtonOutline,
  leftSidebarButtonDisabled,
  leftSidebarWebModeNote,
} from '../Shared/left-sidebar-styles';
import styles from './left-sidebar.module.css';

/**
 * Built-in Design tab for the left sidebar (web / standalone mode).
 * Matches the full Design tab UI presentation; Check Design, Optimize, and
 * Create Calculation Package are stubbed (unavailable without host ECS and run-design).
 */
export function DesignTab() {
  const [showResults, setShowResults] = useState(true);
  const [showOptimizeResults, setShowOptimizeResults] = useState(true);
  const [showSavedOptions, setShowSavedOptions] = useState(true);

  return (
    <div className={styles.designRoot}>
      {/* Design Section Header */}
      <div>
        <div className={styles.designSectionHeaderRow}>
          <Ruler size={16} className={styles.designIconPrimary} />
          <h3 className={styles.designSectionHeading}>Design</h3>
        </div>
        <p className={styles.designIntroText}>
          Verify structural adequacy and optimize member sizes for efficiency.
        </p>
        <div style={leftSidebarWebModeNote}>
          Web mode: design checks, optimization, and reporting run in the host app.
        </div>
      </div>

      {/* Action Buttons */}
      <div className={styles.designActionsColumn}>
        {/* Check Design */}
        <div>
          <div style={leftSidebarLabelTiny}>Check Design</div>
          <button
            type="button"
            style={{ ...leftSidebarButtonPrimary, ...leftSidebarButtonDisabled }}
            disabled
            title="Available in host app"
          >
            <Play size={12} />
            Check Design
          </button>
        </div>

        {/* Optimization */}
        <div>
          <div style={leftSidebarLabelTiny}>Optimization</div>
          <button
            type="button"
            style={{ ...leftSidebarButtonSecondary, ...leftSidebarButtonDisabled }}
            disabled
            title="Available in host app"
          >
            <Sparkles size={12} />
            Optimize
          </button>
        </div>

        {/* Create Calculation Package */}
        <div>
          <div style={leftSidebarLabelTiny}>Reporting</div>
          <button
            type="button"
            style={{ ...leftSidebarButtonOutline, ...leftSidebarButtonDisabled }}
            disabled
            title="Available in host app"
          >
            <FileText size={12} />
            Create Calculation Package
          </button>
        </div>
      </div>

      {/* Saved Optimization Options (empty state) */}
      <div>
        <button
          type="button"
          onClick={() => setShowSavedOptions((v) => !v)}
          className={styles.designCollapsibleTrigger}
          aria-expanded={showSavedOptions}
        >
          <div className={styles.designCollapsibleTriggerInner}>
            {showSavedOptions ? (
              <ChevronDown size={12} className={styles.designChevronIcon} />
            ) : (
              <ChevronRight size={12} className={styles.designChevronIcon} />
            )}
            <Sparkles size={12} className={styles.designIconPrimary} />
            <span>Optimization Options (0)</span>
          </div>
        </button>
        {showSavedOptions && (
          <div className={styles.designCollapseContent}>
            No optimization options. Run Optimize in the host app.
          </div>
        )}
      </div>

      {/* Check Design Results (empty state) */}
      <div>
        <div style={leftSidebarSectionTitle}>Check Design Results</div>
        <div className={styles.designResultsBox}>
          <div className={styles.designResultRow}>
            <span style={{ color: 'var(--ls-muted-fg)' }}>Total Beams</span>
            <span className={styles.designMono}>—</span>
          </div>
          <div className={styles.designResultRow}>
            <span className={styles.designPassingColor}>Passing</span>
            <span className={`${styles.designMono} ${styles.designPassingColor}`}>—</span>
          </div>
          <div className={styles.designResultRow}>
            <span className={styles.designFailingColor}>Failing</span>
            <span className={`${styles.designMono} ${styles.designFailingColor}`}>—</span>
          </div>
          <div className={styles.designResultRowLast}>
            <span style={{ color: 'var(--ls-muted-fg)' }}>Max Utilization</span>
            <span className={styles.designMono}>—</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {}}
          className={styles.designClearButton}
          style={leftSidebarButtonOutline}
          disabled
        >
          Clear Results
        </button>

        <button
          type="button"
          onClick={() => setShowResults((v) => !v)}
          className={`${styles.designCollapsibleTrigger} ${styles.designCollapsibleTriggerWithMargin}`.trim()}
          aria-expanded={showResults}
        >
          <span>Beam Results (0)</span>
          {showResults ? (
            <ChevronDown size={12} className={styles.designChevronIcon} />
          ) : (
            <ChevronRight size={12} className={styles.designChevronIcon} />
          )}
        </button>
        {showResults && (
          <div className={styles.designCollapseContentScroll}>
            No beam results. Run Check Design in the host app.
          </div>
        )}
      </div>

      {/* Optimization Results (empty state) */}
      <div>
        <div style={leftSidebarSectionTitle}>Optimization Results</div>
        <div className={styles.designOptimizationResultsBox}>
          <div className={styles.designOptimizationResultsTitle}>Optimization Results</div>
          <div className={styles.designOptimizationResultRow}>
            <span style={{ color: 'var(--ls-muted-fg)' }}>Total Beams</span>
            <span className={styles.designMono}>—</span>
          </div>
          <div className={styles.designOptimizationResultRow}>
            <span style={{ color: 'var(--ls-muted-fg)' }}>Changed</span>
            <span className={styles.designOptimizationMonoHighlight}>—</span>
          </div>
          <div className={styles.designOptimizationResultRowLast}>
            <span style={{ color: 'var(--ls-muted-fg)' }}>Max Utilization</span>
            <span className={styles.designMono}>—</span>
          </div>
        </div>
        <button
          type="button"
          className={styles.designClearButton}
          style={leftSidebarButtonOutline}
          disabled
        >
          Clear Results
        </button>
        <button
          type="button"
          onClick={() => setShowOptimizeResults((v) => !v)}
          className={`${styles.designCollapsibleTrigger} ${styles.designCollapsibleTriggerWithMarginSmall}`.trim()}
          aria-expanded={showOptimizeResults}
        >
          <span>Optimized Beams (0)</span>
          {showOptimizeResults ? (
            <ChevronDown size={12} className={styles.designChevronIcon} />
          ) : (
            <ChevronRight size={12} className={styles.designChevronIcon} />
          )}
        </button>
        {showOptimizeResults && (
          <div className={styles.designCollapseContentScroll}>
            No optimized beams. Run Optimize in the host app.
          </div>
        )}
      </div>
    </div>
  );
}
