import React, { useState } from 'react';
import { Building2, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { sidebarTheme } from '../Shared/sidebar-theme';
import {
  leftSidebarBorder,
  leftSidebarLabel,
  leftSidebarInput,
  leftSidebarButtonDestructive,
  leftSidebarButtonPrimary,
  leftSidebarButtonDisabled,
  leftSidebarWebModeNote,
} from '../Shared/left-sidebar-styles';

/**
 * Built-in Generation tab for the left sidebar (web / standalone mode).
 * Matches the full Generation tab UI presentation; Clear Scene and
 * Generate Structure are stubbed (unavailable without host ECS and structure generator).
 */
export function GenerationTab() {
  const [expanded, setExpanded] = useState(true);

  return (
    <div style={{ padding: '12px 8px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={leftSidebarWebModeNote}>
        Web mode: structure generation and scene clear run in the host app.
      </div>

      {/* Clear Scene Button */}
      <button type="button" style={{ ...leftSidebarButtonDestructive, height: 36, ...leftSidebarButtonDisabled }} disabled title="Available in host app">
        <Trash2 size={16} />
        Clear Scene
      </button>

      {/* Generate Structure Collapsible */}
      <div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 12,
            background: 'transparent',
            border: leftSidebarBorder,
            borderRadius: 6,
            color: sidebarTheme.foreground,
            fontSize: 14,
            fontWeight: 500,
            cursor: 'pointer',
          }}
          aria-expanded={expanded}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={16} />
            Generate Structure
          </div>
          {expanded ? (
            <ChevronDown size={16} style={{ color: sidebarTheme.mutedForeground }} />
          ) : (
            <ChevronRight size={16} style={{ color: sidebarTheme.mutedForeground }} />
          )}
        </button>

        {expanded && (
          <div style={{ paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Bay Dimensions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <div>
                <label style={leftSidebarLabel}>Width (ft)</label>
                <input type="number" value="30" readOnly style={{ ...leftSidebarInput, opacity: 0.8 }} aria-label="Bay width" />
              </div>
              <div>
                <label style={leftSidebarLabel}>Length (ft)</label>
                <input type="number" value="40" readOnly style={{ ...leftSidebarInput, opacity: 0.8 }} aria-label="Bay length" />
              </div>
              <div>
                <label style={leftSidebarLabel}>Height (ft)</label>
                <input type="number" value="12" readOnly style={{ ...leftSidebarInput, opacity: 0.8 }} aria-label="Bay height" />
              </div>
            </div>

            {/* Grid Configuration */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={leftSidebarLabel}>Grids X</label>
                <input type="number" value="2" readOnly style={{ ...leftSidebarInput, opacity: 0.8 }} aria-label="Grids X" />
              </div>
              <div>
                <label style={leftSidebarLabel}>Grids Y</label>
                <input type="number" value="3" readOnly style={{ ...leftSidebarInput, opacity: 0.8 }} aria-label="Grids Y" />
              </div>
            </div>

            {/* Secondary Beams & Levels */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={leftSidebarLabel}>Secondary Beams</label>
                <input type="number" value="2" readOnly style={{ ...leftSidebarInput, opacity: 0.8 }} aria-label="Secondary beams" />
              </div>
              <div>
                <label style={leftSidebarLabel}>Levels</label>
                <input type="number" value="1" readOnly style={{ ...leftSidebarInput, opacity: 0.8 }} aria-label="Levels" />
              </div>
            </div>

            {/* Roof Pitch */}
            <div>
              <label style={leftSidebarLabel}>Roof Pitch (X:12)</label>
              <input type="number" value="4" readOnly style={{ ...leftSidebarInput, opacity: 0.8 }} aria-label="Roof pitch" />
            </div>

            {/* Generate Button */}
            <button type="button" style={{ ...leftSidebarButtonPrimary, height: 36, ...leftSidebarButtonDisabled }} disabled title="Available in host app">
              <Building2 size={16} />
              Generate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
