import { useState } from 'react';
import { Play, RefreshCw, ChevronDown, ChevronRight, ArrowRight, ArrowLeft } from 'lucide-react';
import { useEcsStore } from '@/contexts/ECSContext';
import {
  leftSidebarLabelSmall,
  leftSidebarButtonSmall,
  leftSidebarButtonDisabled,
  leftSidebarWebModeNote,
  leftSidebarTextareaSmall,
  leftSidebarCollapsibleTrigger,
} from '../Shared/sidebar-styles';
import styles from '../Shared/sidebar.module.css';

/**
 * Built-in Workflows tab for the left sidebar (web / standalone mode).
 * Matches the full Workflows tab UI presentation; shared workflow selection,
 * dynamic form, and run are stubbed (unavailable without host bridge and Rhino Worker).
 */
const MOCK_WORKFLOWS = ['Choose a workflow...', 'Analyze Beams', 'Generate Structure', 'Check Design', 'Optimize'];

export default function WorkflowsTab() {
  const [showInput, setShowInput] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [workflow, setWorkflow] = useState(MOCK_WORKFLOWS[0]);
  const [selectedModelId, setSelectedModelId] = useState('');
  const models = useEcsStore((s) => s.models);

  return (
    <div className={styles.workflowsRoot}>
      <div style={leftSidebarWebModeNote}>
        Web mode: shared workflows run in the host app with Rhino Worker.
      </div>

      {/* Model Selection */}
      <div>
        <div className={styles.workflowsSectionHeaderRow}>
          <label style={leftSidebarLabelSmall}>Model</label>
        </div>
        <select
          className={styles.dropdown}
          value={selectedModelId}
          onChange={(e) => setSelectedModelId(e.target.value)}
          aria-label="Select model"
        >
          <option value="">{models.length === 0 ? 'No models' : 'Select model...'}</option>
          {models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {/* Workflow Selection */}
      <div>
        <div className={styles.workflowsSectionHeaderRow}>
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
        <select
          className={styles.dropdown}
          value={workflow}
          onChange={(e) => setWorkflow(e.target.value)}
          aria-label="Select workflow"
        >
          {MOCK_WORKFLOWS.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
      </div>

      {/* Form placeholder (dynamic form in host) */}
      <div className={styles.workflowsFormPlaceholder}>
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
          <span className={styles.workflowsCollapseTriggerInner}>
            <ArrowRight size={10} className={styles.workflowsInputIcon} />
            Input Data
          </span>
          {showInput ? (
            <ChevronDown size={10} className={styles.workflowsChevronIcon} />
          ) : (
            <ChevronRight size={10} className={styles.workflowsChevronIcon} />
          )}
        </button>
        {showInput && (
          <div className={styles.workflowsCollapseContent}>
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
            <ChevronDown size={10} className={styles.workflowsChevronIcon} />
          ) : (
            <ChevronRight size={10} className={styles.workflowsChevronIcon} />
          )}
        </button>
        {showSteps && (
          <div className={styles.workflowsCollapseContent}>
            No step results. Run a workflow in the host app.
          </div>
        )}
      </div>

      {/* Output */}
      <div>
        <label className={styles.workflowsOutputLabel} style={leftSidebarLabelSmall}>
          <ArrowLeft size={10} className={styles.workflowsOutputIcon} />
          Output
        </label>
        <textarea
          readOnly
          placeholder="Output will appear here after execution..."
          value=""
          className={styles.workflowsTextareaDisabled}
          style={leftSidebarTextareaSmall}
          aria-label="Workflow output"
        />
      </div>
    </div>
  );
}
