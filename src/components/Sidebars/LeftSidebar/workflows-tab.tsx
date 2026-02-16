import { useState } from 'react';
import { Play, RefreshCw, ChevronDown, ChevronRight, ArrowRight, ArrowLeft } from 'lucide-react';
import {
  leftSidebarLabelSmall,
  leftSidebarButtonSmall,
  leftSidebarButtonDisabled,
  leftSidebarWebModeNote,
  leftSidebarTextareaSmall,
  leftSidebarCollapsibleTrigger,
} from '../Shared/left-sidebar-styles';
import styles from './workflows-tab.module.css';

/**
 * Built-in Workflows tab for the left sidebar (web / standalone mode).
 * Matches the full Workflows tab UI presentation; shared workflow selection,
 * dynamic form, and run are stubbed (unavailable without host bridge and Rhino Worker).
 */
export function WorkflowsTab() {
  const [showInput, setShowInput] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div className={styles.root}>
      <div style={leftSidebarWebModeNote}>
        Web mode: shared workflows run in the host app with Rhino Worker.
      </div>

      {/* Workflow Selection */}
      <div>
        <div className={styles.sectionHeaderRow}>
          <label style={leftSidebarLabelSmall}>Select Workflow</label>
          <button
            type="button"
            className={styles.reloadButton}
            disabled
            title="Reload workflows (available in host app)"
            aria-label="Reload workflows"
          >
            <RefreshCw size={10} />
          </button>
        </div>
        <div className={styles.workflowDropdown}>
          Choose a workflow...
        </div>
      </div>

      {/* Form placeholder (dynamic form in host) */}
      <div className={styles.formPlaceholder}>
        Workflow form appears when a workflow is selected (host app).
      </div>

      {/* Run Button */}
      <button type="button" style={{ ...leftSidebarButtonSmall, ...leftSidebarButtonDisabled }} disabled title="Available in host app">
        <Play size={10} />
        Run Workflow
      </button>

      {/* Input Data (empty, collapsible) */}
      <div>
        <button
          type="button"
          onClick={() => setShowInput((v) => !v)}
          style={leftSidebarCollapsibleTrigger(24)}
          aria-expanded={showInput}
        >
          <span className={styles.collapseTriggerInner}>
            <ArrowRight size={10} className={styles.inputIcon} />
            Input Data
          </span>
          {showInput ? (
            <ChevronDown size={10} className={styles.chevronIcon} />
          ) : (
            <ChevronRight size={10} className={styles.chevronIcon} />
          )}
        </button>
        {showInput && (
          <div className={styles.collapseContent}>
            No input data. Run a workflow in the host app.
          </div>
        )}
      </div>

      {/* Step Results (empty, collapsible) */}
      <div>
        <button
          type="button"
          onClick={() => setShowSteps((v) => !v)}
          style={leftSidebarCollapsibleTrigger(24)}
          aria-expanded={showSteps}
        >
          <span>Step Results (0)</span>
          {showSteps ? (
            <ChevronDown size={10} className={styles.chevronIcon} />
          ) : (
            <ChevronRight size={10} className={styles.chevronIcon} />
          )}
        </button>
        {showSteps && (
          <div className={styles.collapseContent}>
            No step results. Run a workflow in the host app.
          </div>
        )}
      </div>

      {/* Output */}
      <div>
        <label className={styles.outputLabel} style={leftSidebarLabelSmall}>
          <ArrowLeft size={10} className={styles.outputIcon} />
          Output
        </label>
        <textarea
          readOnly
          placeholder="Output will appear here after execution..."
          value=""
          className={styles.textareaDisabled}
          style={leftSidebarTextareaSmall}
          aria-label="Workflow output"
        />
      </div>
    </div>
  );
}
