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
import styles from './left-sidebar.module.css';

/**
 * Built-in Generation tab for the left sidebar (web / standalone mode).
 * Matches the full Generation tab UI presentation; Clear Scene and
 * Generate Structure are stubbed (unavailable without host ECS and structure generator).
 */
export function GenerationTab() {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className={styles.generationRoot}>
      <div style={leftSidebarWebModeNote}>
        Web mode: structure generation and scene clear run in the host app.
      </div>

      {/* Clear Scene Button */}
      <button
        type="button"
        className={styles.generationClearButton}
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
          className={styles.generationCollapsibleTrigger}
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          <div className={styles.generationCollapsibleTriggerInner}>
            <Building2 size={16} />
            Generate Structure
          </div>
          {expanded ? (
            <ChevronDown size={16} className={styles.generationChevronIcon} />
          ) : (
            <ChevronRight size={16} className={styles.generationChevronIcon} />
          )}
        </button>

        {expanded && (
          <div className={styles.generationCollapseContent}>
            {/* Bay Dimensions */}
            <div className={styles.generationGrid3}>
              <div>
                <label className={styles.generationLabelBlock} style={leftSidebarLabel}>Width (ft)</label>
                <input type="number" value="30" readOnly className={styles.generationInputDisabled} style={leftSidebarInput} aria-label="Bay width" />
              </div>
              <div>
                <label className={styles.generationLabelBlock} style={leftSidebarLabel}>Length (ft)</label>
                <input type="number" value="40" readOnly className={styles.generationInputDisabled} style={leftSidebarInput} aria-label="Bay length" />
              </div>
              <div>
                <label className={styles.generationLabelBlock} style={leftSidebarLabel}>Height (ft)</label>
                <input type="number" value="12" readOnly className={styles.generationInputDisabled} style={leftSidebarInput} aria-label="Bay height" />
              </div>
            </div>

            {/* Grid Configuration */}
            <div className={styles.generationGrid2}>
              <div>
                <label className={styles.generationLabelBlock} style={leftSidebarLabel}>Grids X</label>
                <input type="number" value="2" readOnly className={styles.generationInputDisabled} style={leftSidebarInput} aria-label="Grids X" />
              </div>
              <div>
                <label className={styles.generationLabelBlock} style={leftSidebarLabel}>Grids Y</label>
                <input type="number" value="3" readOnly className={styles.generationInputDisabled} style={leftSidebarInput} aria-label="Grids Y" />
              </div>
            </div>

            {/* Secondary Beams & Levels */}
            <div className={styles.generationGrid2}>
              <div>
                <label className={styles.generationLabelBlock} style={leftSidebarLabel}>Secondary Beams</label>
                <input type="number" value="2" readOnly className={styles.generationInputDisabled} style={leftSidebarInput} aria-label="Secondary beams" />
              </div>
              <div>
                <label className={styles.generationLabelBlock} style={leftSidebarLabel}>Levels</label>
                <input type="number" value="1" readOnly className={styles.generationInputDisabled} style={leftSidebarInput} aria-label="Levels" />
              </div>
            </div>

            {/* Roof Pitch */}
            <div>
              <label className={styles.generationLabelBlock} style={leftSidebarLabel}>Roof Pitch (X:12)</label>
              <input type="number" value="4" readOnly className={styles.generationInputDisabled} style={leftSidebarInput} aria-label="Roof pitch" />
            </div>

            {/* Generate Button */}
            <button
              type="button"
              className={styles.generationGenerateButton}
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
