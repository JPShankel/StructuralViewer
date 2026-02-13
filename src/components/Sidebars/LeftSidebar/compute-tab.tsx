import React, { useState } from 'react';
import { Play, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

const border = `1px solid ${sidebarTheme.borderSubtle}`;
const borderStrong = `1px solid ${sidebarTheme.borderStrong}`;

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  color: sidebarTheme.mutedForeground,
  marginBottom: 6,
};

const buttonPrimary: React.CSSProperties = {
  width: '100%',
  height: 32,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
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

const textareaStyle: React.CSSProperties = {
  width: '100%',
  minHeight: 120,
  maxHeight: 200,
  padding: 8,
  fontSize: 12,
  fontFamily: 'monospace',
  borderRadius: 6,
  border,
  background: sidebarTheme.accent,
  color: sidebarTheme.foreground,
  resize: 'none' as const,
  boxSizing: 'border-box',
  opacity: 0.8,
};

const textareaOutputStyle: React.CSSProperties = {
  ...textareaStyle,
  minHeight: 150,
  maxHeight: 300,
  background: `${sidebarTheme.accent}80`,
};

/**
 * Built-in Compute tab for the left sidebar (web / standalone mode).
 * Matches the full Compute tab UI presentation; workflow selection and run
 * are stubbed (unavailable without host bridge and Rhino Worker).
 */
export function ComputeTab() {
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div style={{ padding: '12px 8px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={webModeNote}>
        Web mode: workflows run in the host app with Rhino Worker.
      </div>

      {/* Workflow Selection */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <label style={labelStyle}>Select Workflow</label>
          <button
            type="button"
            style={{
              width: 24,
              height: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'transparent',
              border: 'none',
              borderRadius: 4,
              color: sidebarTheme.mutedForeground,
              cursor: 'not-allowed',
              opacity: 0.6,
            }}
            disabled
            title="Reload workflows (available in host app)"
            aria-label="Reload workflows"
          >
            <RefreshCw size={12} />
          </button>
        </div>
        <div
          style={{
            height: 32,
            padding: '0 8px',
            display: 'flex',
            alignItems: 'center',
            fontSize: 12,
            color: sidebarTheme.mutedForeground,
            borderRadius: 6,
            border,
            background: sidebarTheme.accent,
            opacity: 0.8,
          }}
        >
          Choose a workflow...
        </div>
      </div>

      {/* Run Button */}
      <button type="button" style={buttonPrimary} disabled title="Available in host app">
        <Play size={12} />
        Run Workflow
      </button>

      {/* Input Parameters */}
      <div>
        <label style={{ ...labelStyle, display: 'block' }}>Input Parameters</label>
        <textarea
          readOnly
          placeholder="Enter JSON input..."
          value="{}"
          style={textareaStyle}
          aria-label="Input parameters"
        />
      </div>

      {/* Step Results (empty, collapsible) */}
      <div>
        <button
          type="button"
          onClick={() => setShowSteps((v) => !v)}
          style={{
            width: '100%',
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 8px',
            background: 'transparent',
            border: 'none',
            color: sidebarTheme.foreground,
            fontSize: 12,
            cursor: 'pointer',
            borderRadius: 6,
          }}
          aria-expanded={showSteps}
        >
          <span>Step Results (0)</span>
          {showSteps ? (
            <ChevronDown size={12} style={{ color: sidebarTheme.mutedForeground }} />
          ) : (
            <ChevronRight size={12} style={{ color: sidebarTheme.mutedForeground }} />
          )}
        </button>
        {showSteps && (
          <div
            style={{
              padding: 8,
              fontSize: 11,
              color: sidebarTheme.mutedForeground,
              borderLeft: border,
              marginLeft: 8,
            }}
          >
            No step results. Run a workflow in the host app.
          </div>
        )}
      </div>

      {/* Output */}
      <div>
        <label style={{ ...labelStyle, display: 'block' }}>Output</label>
        <textarea
          readOnly
          placeholder="Output will appear here after execution..."
          value=""
          style={textareaOutputStyle}
          aria-label="Workflow output"
        />
      </div>
    </div>
  );
}
