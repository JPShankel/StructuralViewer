import React, { useState } from 'react';
import { Building2, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

const border = `1px solid ${sidebarTheme.borderSubtle}`;
const borderStrong = `1px solid ${sidebarTheme.borderStrong}`;

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 500,
  color: sidebarTheme.mutedForeground,
  marginBottom: 4,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  height: 32,
  padding: '0 8px',
  fontSize: 12,
  fontFamily: 'inherit',
  borderRadius: 6,
  border,
  background: sidebarTheme.accent,
  color: sidebarTheme.foreground,
  boxSizing: 'border-box',
  opacity: 0.8,
};

const buttonDestructive: React.CSSProperties = {
  width: '100%',
  height: 36,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  fontSize: 12,
  fontFamily: 'inherit',
  borderRadius: 6,
  border: 'none',
  cursor: 'pointer',
  color: 'oklch(0.99 0 0)',
  background: sidebarTheme.destructive,
  opacity: 0.6,
};

const buttonPrimary: React.CSSProperties = {
  width: '100%',
  height: 36,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  fontSize: 12,
  fontFamily: 'inherit',
  borderRadius: 6,
  border: 'none',
  cursor: 'pointer',
  color: 'oklch(0.99 0 0)',
  background: sidebarTheme.primary,
  opacity: 0.6,
};

const webModeNote: React.CSSProperties = {
  fontSize: 10,
  color: sidebarTheme.mutedForeground,
  marginBottom: 12,
  padding: '6px 8px',
  borderRadius: 6,
  background: sidebarTheme.accent,
  border: borderStrong,
};

/**
 * Built-in Generation tab for the left sidebar (web / standalone mode).
 * Matches the full Generation tab UI presentation; Clear Scene and
 * Generate Structure are stubbed (unavailable without host ECS and structure generator).
 */
export function GenerationTab() {
  const [expanded, setExpanded] = useState(true);

  return (
    <div style={{ padding: '12px 8px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={webModeNote}>
        Web mode: structure generation and scene clear run in the host app.
      </div>

      {/* Clear Scene Button */}
      <button type="button" style={buttonDestructive} disabled title="Available in host app">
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
            border,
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
                <label style={labelStyle}>Width (ft)</label>
                <input type="number" value="30" readOnly style={inputStyle} aria-label="Bay width" />
              </div>
              <div>
                <label style={labelStyle}>Length (ft)</label>
                <input type="number" value="40" readOnly style={inputStyle} aria-label="Bay length" />
              </div>
              <div>
                <label style={labelStyle}>Height (ft)</label>
                <input type="number" value="12" readOnly style={inputStyle} aria-label="Bay height" />
              </div>
            </div>

            {/* Grid Configuration */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={labelStyle}>Grids X</label>
                <input type="number" value="2" readOnly style={inputStyle} aria-label="Grids X" />
              </div>
              <div>
                <label style={labelStyle}>Grids Y</label>
                <input type="number" value="3" readOnly style={inputStyle} aria-label="Grids Y" />
              </div>
            </div>

            {/* Secondary Beams & Levels */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={labelStyle}>Secondary Beams</label>
                <input type="number" value="2" readOnly style={inputStyle} aria-label="Secondary beams" />
              </div>
              <div>
                <label style={labelStyle}>Levels</label>
                <input type="number" value="1" readOnly style={inputStyle} aria-label="Levels" />
              </div>
            </div>

            {/* Roof Pitch */}
            <div>
              <label style={labelStyle}>Roof Pitch (X:12)</label>
              <input type="number" value="4" readOnly style={inputStyle} aria-label="Roof pitch" />
            </div>

            {/* Generate Button */}
            <button type="button" style={buttonPrimary} disabled title="Available in host app">
              <Building2 size={16} />
              Generate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
