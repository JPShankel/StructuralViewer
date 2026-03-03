import { useState } from 'react';
import { Play, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';
import { useEcsStore } from '@/contexts/ECSContext';
import {
  leftSidebarLabel,
  leftSidebarButtonPrimary,
  leftSidebarButtonDisabled,
  leftSidebarWebModeNote,
  leftSidebarTextarea,
  leftSidebarTextareaOutput,
  leftSidebarCollapsibleTrigger,
} from '../Shared/sidebar-styles';
import styles from '../Shared/sidebar.module.css';

/**
 * Built-in Compute tab for the left sidebar (web / standalone mode).
 * Matches the full Compute tab UI presentation; workflow selection and run
 * are stubbed (unavailable without host bridge and Rhino Worker).
 */
const MOCK_WORKFLOWS = ['Choose a workflow...', 'Analyze Beams', 'Generate Structure', 'Check Design', 'Optimize'];

export default function ComputeTab() {
  const [showSteps, setShowSteps] = useState(false);
  const [workflow, setWorkflow] = useState(MOCK_WORKFLOWS[0]);
  const [selectedModelId, setSelectedModelId] = useState('');
  const models = useEcsStore((s) => s.models);

  return (
    <div className={styles.computeRoot}>
      <div style={leftSidebarWebModeNote}>
        Web mode: workflows run in the host app with Rhino Worker.
      </div>

      {/* Model Selection */}
      <div>
        <label className={styles.labelBlock} style={leftSidebarLabel}>Model</label>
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
        <div className={styles.computeSectionHeaderRow}>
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
          className={styles.computeTextareaDisabled}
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
            <ChevronDown size={12} className={styles.computeChevronIcon} />
          ) : (
            <ChevronRight size={12} className={styles.computeChevronIcon} />
          )}
        </button>
        {showSteps && (
          <div className={styles.computeStepResultsContent}>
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
