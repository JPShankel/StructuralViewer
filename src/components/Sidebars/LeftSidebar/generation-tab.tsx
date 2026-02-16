import { useState } from 'react';
import { Building2, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import {
  leftSidebarLabel,
  leftSidebarInput,
  leftSidebarButtonDestructive,
  leftSidebarButtonPrimary,
  leftSidebarButtonDisabled,
  leftSidebarWebModeNote,
} from '../Shared/left-sidebar-styles';
import styles from './generation-tab.module.css';

/**
 * Built-in Generation tab for the left sidebar (web / standalone mode).
 * Matches the full Generation tab UI presentation; Clear Scene and
 * Generate Structure are stubbed (unavailable without host ECS and structure generator).
 */
export function GenerationTab() {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className={styles.root}>
      <div style={leftSidebarWebModeNote}>
        Web mode: structure generation and scene clear run in the host app.
      </div>

      {/* Clear Scene Button */}
      <button
        type="button"
        className={styles.clearButton}
        style={{ ...leftSidebarButtonDestructive, ...leftSidebarButtonDisabled }}
        disabled
        title="Available in host app"
      >
        <Trash2 size={16} />
        Clear Scene
      </button>

      {/* Generate Structure Collapsible */}
      <div>
        <button
          type="button"
          className={styles.collapsibleTrigger}
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          <div className={styles.collapsibleTriggerInner}>
            <Building2 size={16} />
            Generate Structure
          </div>
          {expanded ? (
            <ChevronDown size={16} className={styles.chevronIcon} />
          ) : (
            <ChevronRight size={16} className={styles.chevronIcon} />
          )}
        </button>

        {expanded && (
          <div className={styles.collapseContent}>
            {/* Bay Dimensions */}
            <div className={styles.grid3}>
              <div>
                <label className={styles.labelBlock} style={leftSidebarLabel}>Width (ft)</label>
                <input type="number" value="30" readOnly className={styles.inputDisabled} style={leftSidebarInput} aria-label="Bay width" />
              </div>
              <div>
                <label className={styles.labelBlock} style={leftSidebarLabel}>Length (ft)</label>
                <input type="number" value="40" readOnly className={styles.inputDisabled} style={leftSidebarInput} aria-label="Bay length" />
              </div>
              <div>
                <label className={styles.labelBlock} style={leftSidebarLabel}>Height (ft)</label>
                <input type="number" value="12" readOnly className={styles.inputDisabled} style={leftSidebarInput} aria-label="Bay height" />
              </div>
            </div>

            {/* Grid Configuration */}
            <div className={styles.grid2}>
              <div>
                <label className={styles.labelBlock} style={leftSidebarLabel}>Grids X</label>
                <input type="number" value="2" readOnly className={styles.inputDisabled} style={leftSidebarInput} aria-label="Grids X" />
              </div>
              <div>
                <label className={styles.labelBlock} style={leftSidebarLabel}>Grids Y</label>
                <input type="number" value="3" readOnly className={styles.inputDisabled} style={leftSidebarInput} aria-label="Grids Y" />
              </div>
            </div>

            {/* Secondary Beams & Levels */}
            <div className={styles.grid2}>
              <div>
                <label className={styles.labelBlock} style={leftSidebarLabel}>Secondary Beams</label>
                <input type="number" value="2" readOnly className={styles.inputDisabled} style={leftSidebarInput} aria-label="Secondary beams" />
              </div>
              <div>
                <label className={styles.labelBlock} style={leftSidebarLabel}>Levels</label>
                <input type="number" value="1" readOnly className={styles.inputDisabled} style={leftSidebarInput} aria-label="Levels" />
              </div>
            </div>

            {/* Roof Pitch */}
            <div>
              <label className={styles.labelBlock} style={leftSidebarLabel}>Roof Pitch (X:12)</label>
              <input type="number" value="4" readOnly className={styles.inputDisabled} style={leftSidebarInput} aria-label="Roof pitch" />
            </div>

            {/* Generate Button */}
            <button
              type="button"
              className={styles.generateButton}
              style={{ ...leftSidebarButtonPrimary, ...leftSidebarButtonDisabled }}
              disabled
              title="Available in host app"
            >
              <Building2 size={16} />
              Generate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
