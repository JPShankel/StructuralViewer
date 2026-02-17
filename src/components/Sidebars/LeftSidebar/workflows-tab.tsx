import React, { useState } from 'react';
import { Play, RefreshCw, ChevronDown, ChevronRight, ArrowRight, ArrowLeft } from 'lucide-react';
import { sidebarTheme } from '../Shared/sidebar-theme';
import {
  leftSidebarBorder,
  leftSidebarLabelSmall,
  leftSidebarButtonSmall,
  leftSidebarButtonDisabled,
  leftSidebarWebModeNote,
  leftSidebarTextareaSmall,
  leftSidebarCollapsibleTrigger,
} from '../Shared/left-sidebar-styles';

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
      <div style={leftSidebarWebModeNote}>
        Web mode: shared workflows run in the host app with Rhino Worker.
      </div>

      {/* Workflow Selection */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <label style={leftSidebarLabelSmall}>Select Workflow</label>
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
            border: leftSidebarBorder,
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
          border: leftSidebarBorder,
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
              borderLeft: leftSidebarBorder,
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
          style={leftSidebarCollapsibleTrigger(24)}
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
        <label style={{ ...leftSidebarLabelSmall, display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
          <ArrowLeft size={10} style={{ color: 'oklch(0.6 0.15 145)' }} />
          Output
        </label>
        <textarea
          readOnly
          placeholder="Output will appear here after execution..."
          value=""
          style={{ ...leftSidebarTextareaSmall, opacity: 0.8 }}
          aria-label="Workflow output"
        />
      </div>
    </div>
  );
}
