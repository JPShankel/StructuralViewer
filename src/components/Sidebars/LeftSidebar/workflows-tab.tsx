import React, { useState } from 'react';
import { Play, RefreshCw, ChevronDown, ChevronRight, ArrowRight, ArrowLeft } from 'lucide-react';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

const border = `1px solid ${sidebarTheme.borderSubtle}`;
const borderStrong = `1px solid ${sidebarTheme.borderStrong}`;

const labelStyle: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 600,
  color: sidebarTheme.mutedForeground,
  marginBottom: 4,
};

const buttonPrimary: React.CSSProperties = {
  width: '100%',
  height: 28,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  fontSize: 10,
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
  marginBottom: 10,
  padding: '6px 8px',
  borderRadius: 6,
  background: sidebarTheme.accent,
  border: borderStrong,
};

const textareaStyle: React.CSSProperties = {
  width: '100%',
  minHeight: 80,
  maxHeight: 150,
  padding: 6,
  fontSize: 9,
  fontFamily: 'monospace',
  borderRadius: 6,
  border,
  background: `${sidebarTheme.accent}80`,
  color: sidebarTheme.foreground,
  resize: 'none' as const,
  boxSizing: 'border-box',
  opacity: 0.8,
};

/**
 * Built-in Workflows tab for the left sidebar (web / standalone mode).
 * Matches the full Workflows tab UI presentation; shared workflow selection,
 * dynamic form, and run are stubbed (unavailable without host bridge and Rhino Worker).
 */
export function WorkflowsTab() {
  const [showInput, setShowInput] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div style={{ padding: '12px 8px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={webModeNote}>
        Web mode: shared workflows run in the host app with Rhino Worker.
      </div>

      {/* Workflow Selection */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <label style={labelStyle}>Select Workflow</label>
          <button
            type="button"
            style={{
              width: 20,
              height: 20,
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
            <RefreshCw size={10} />
          </button>
        </div>
        <div
          style={{
            height: 28,
            padding: '0 8px',
            display: 'flex',
            alignItems: 'center',
            fontSize: 10,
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

      {/* Form placeholder (dynamic form in host) */}
      <div
        style={{
          padding: 10,
          borderRadius: 6,
          border,
          background: sidebarTheme.accent,
          fontSize: 10,
          color: sidebarTheme.mutedForeground,
          textAlign: 'center',
          opacity: 0.8,
        }}
      >
        Workflow form appears when a workflow is selected (host app).
      </div>

      {/* Run Button */}
      <button type="button" style={buttonPrimary} disabled title="Available in host app">
        <Play size={10} />
        Run Workflow
      </button>

      {/* Input Data (empty, collapsible) */}
      <div>
        <button
          type="button"
          onClick={() => setShowInput((v) => !v)}
          style={{
            width: '100%',
            height: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 8px',
            background: 'transparent',
            border: 'none',
            color: sidebarTheme.foreground,
            fontSize: 10,
            cursor: 'pointer',
            borderRadius: 6,
          }}
          aria-expanded={showInput}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <ArrowRight size={10} style={{ color: 'oklch(0.75 0.15 85)' }} />
            Input Data
          </span>
          {showInput ? (
            <ChevronDown size={10} style={{ color: sidebarTheme.mutedForeground }} />
          ) : (
            <ChevronRight size={10} style={{ color: sidebarTheme.mutedForeground }} />
          )}
        </button>
        {showInput && (
          <div
            style={{
              padding: 6,
              fontSize: 9,
              color: sidebarTheme.mutedForeground,
              borderLeft: border,
              marginLeft: 8,
            }}
          >
            No input data. Run a workflow in the host app.
          </div>
        )}
      </div>

      {/* Step Results (empty, collapsible) */}
      <div>
        <button
          type="button"
          onClick={() => setShowSteps((v) => !v)}
          style={{
            width: '100%',
            height: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 8px',
            background: 'transparent',
            border: 'none',
            color: sidebarTheme.foreground,
            fontSize: 10,
            cursor: 'pointer',
            borderRadius: 6,
          }}
          aria-expanded={showSteps}
        >
          <span>Step Results (0)</span>
          {showSteps ? (
            <ChevronDown size={10} style={{ color: sidebarTheme.mutedForeground }} />
          ) : (
            <ChevronRight size={10} style={{ color: sidebarTheme.mutedForeground }} />
          )}
        </button>
        {showSteps && (
          <div
            style={{
              padding: 6,
              fontSize: 9,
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
        <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
          <ArrowLeft size={10} style={{ color: 'oklch(0.6 0.15 145)' }} />
          Output
        </label>
        <textarea
          readOnly
          placeholder="Output will appear here after execution..."
          value=""
          style={textareaStyle}
          aria-label="Workflow output"
        />
      </div>
    </div>
  );
}
