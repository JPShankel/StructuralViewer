import { useState } from 'react';
import { Play, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';
import {
  leftSidebarLabel,
  leftSidebarButtonPrimary,
  leftSidebarButtonDisabled,
  leftSidebarWebModeNote,
  leftSidebarTextarea,
  leftSidebarTextareaOutput,
  leftSidebarCollapsibleTrigger,
} from '../Shared/left-sidebar-styles';
import styles from './compute-tab.module.css';

/**
 * Built-in Compute tab for the left sidebar (web / standalone mode).
 * Matches the full Compute tab UI presentation; workflow selection and run
 * are stubbed (unavailable without host bridge and Rhino Worker).
 */
export function ComputeTab() {
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div className={styles.root}>
      <div style={leftSidebarWebModeNote}>
        Web mode: workflows run in the host app with Rhino Worker.
      </div>

      {/* Workflow Selection */}
      <div>
        <div className={styles.sectionHeaderRow}>
          <label style={leftSidebarLabel}>Select Workflow</label>
          <button
            type="button"
            className={styles.reloadButton}
            disabled
            title="Reload workflows (available in host app)"
            aria-label="Reload workflows"
          >
            <RefreshCw size={12} />
          </button>
        </div>
        <div className={styles.workflowDropdown}>
          Choose a workflow...
        </div>
      </div>

      {/* Run Button */}
      <button type="button" style={{ ...leftSidebarButtonPrimary, ...leftSidebarButtonDisabled }} disabled title="Available in host app">
        <Play size={12} />
        Run Workflow
      </button>

      {/* Input Parameters */}
      <div>
        <label className={styles.labelBlock} style={leftSidebarLabel}>Input Parameters</label>
        <textarea
          readOnly
          placeholder="Enter JSON input..."
          value="{}"
          className={styles.textareaDisabled}
          style={leftSidebarTextarea}
          aria-label="Input parameters"
        />
      </div>

      {/* Step Results (empty, collapsible) */}
      <div>
        <button
          type="button"
          onClick={() => setShowSteps((v) => !v)}
          style={leftSidebarCollapsibleTrigger(28)}
          aria-expanded={showSteps}
        >
          <span>Step Results (0)</span>
          {showSteps ? (
            <ChevronDown size={12} className={styles.chevronIcon} />
          ) : (
            <ChevronRight size={12} className={styles.chevronIcon} />
          )}
        </button>
        {showSteps && (
          <div className={styles.stepResultsContent}>
            No step results. Run a workflow in the host app.
          </div>
        )}
      </div>

      {/* Output */}
      <div>
        <label className={styles.labelBlock} style={leftSidebarLabel}>Output</label>
        <textarea
          readOnly
          placeholder="Output will appear here after execution..."
          value=""
          style={leftSidebarTextareaOutput}
          aria-label="Workflow output"
        />
      </div>
    </div>
  );
}
