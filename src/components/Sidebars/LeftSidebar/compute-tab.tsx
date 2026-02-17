import React, { useState } from 'react';
import { Play, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';
import { sidebarTheme } from '../Shared/sidebar-theme';
import {
  leftSidebarBorder,
  leftSidebarLabel,
  leftSidebarButtonPrimary,
  leftSidebarButtonDisabled,
  leftSidebarWebModeNote,
  leftSidebarTextarea,
  leftSidebarTextareaOutput,
  leftSidebarCollapsibleTrigger,
} from '../Shared/left-sidebar-styles';

/**
 * Built-in Compute tab for the left sidebar (web / standalone mode).
 * Matches the full Compute tab UI presentation; workflow selection and run
 * are stubbed (unavailable without host bridge and Rhino Worker).
 */
export function ComputeTab() {
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div style={{ padding: '12px 8px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={leftSidebarWebModeNote}>
        Web mode: workflows run in the host app with Rhino Worker.
      </div>

      {/* Workflow Selection */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <label style={leftSidebarLabel}>Select Workflow</label>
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
            border: leftSidebarBorder,
            background: sidebarTheme.accent,
            opacity: 0.8,
          }}
        >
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
        <label style={{ ...leftSidebarLabel, display: 'block' }}>Input Parameters</label>
        <textarea
          readOnly
          placeholder="Enter JSON input..."
          value="{}"
          style={{ ...leftSidebarTextarea, opacity: 0.8 }}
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
              borderLeft: leftSidebarBorder,
              marginLeft: 8,
            }}
          >
            No step results. Run a workflow in the host app.
          </div>
        )}
      </div>

      {/* Output */}
      <div>
        <label style={{ ...leftSidebarLabel, display: 'block' }}>Output</label>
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
