import React, { useState } from 'react';
import {
  Play,
  Loader2,
  Sparkles,
  Ruler,
  FileText,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

const border = `1px solid ${sidebarTheme.borderSubtle}`;
const borderStrong = `1px solid ${sidebarTheme.borderStrong}`;

const sectionTitle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: 0.8,
  color: sidebarTheme.mutedForeground,
  marginBottom: 8,
};

const labelSmall: React.CSSProperties = {
  fontSize: 9,
  textTransform: 'uppercase',
  letterSpacing: 1,
  color: sidebarTheme.mutedForeground,
  marginBottom: 6,
  fontWeight: 500,
};

const buttonBase: React.CSSProperties = {
  width: '100%',
  height: 32,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  fontSize: 12,
  fontFamily: 'inherit',
  borderRadius: 6,
  border,
  cursor: 'pointer',
  color: sidebarTheme.foreground,
  background: sidebarTheme.accent,
};

const buttonPrimary: React.CSSProperties = {
  ...buttonBase,
  background: sidebarTheme.primary,
  color: 'oklch(0.99 0 0)',
  border: 'none',
};

const buttonSecondary: React.CSSProperties = {
  ...buttonBase,
  background: sidebarTheme.accent,
};

const buttonOutline: React.CSSProperties = {
  ...buttonBase,
  background: 'transparent',
};

const buttonDisabled: React.CSSProperties = {
  opacity: 0.6,
  cursor: 'not-allowed',
};

const webModeNote: React.CSSProperties = {
  fontSize: 10,
  color: sidebarTheme.mutedForeground,
  marginTop: 8,
  padding: '6px 8px',
  borderRadius: 6,
  background: sidebarTheme.accent,
  border: borderStrong,
};

/**
 * Built-in Design tab for the left sidebar (web / standalone mode).
 * Matches the full Design tab UI presentation; Check Design, Optimize, and
 * Create Calculation Package are stubbed (unavailable without host ECS and run-design).
 */
export function DesignTab() {
  const [showResults, setShowResults] = useState(true);
  const [showOptimizeResults, setShowOptimizeResults] = useState(true);
  const [showSavedOptions, setShowSavedOptions] = useState(true);

  return (
    <div style={{ padding: '16px 8px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Design Section Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Ruler size={16} style={{ color: sidebarTheme.primary }} />
          <h3 style={{ fontSize: 14, fontWeight: 600, color: sidebarTheme.foreground, margin: 0 }}>
            Design
          </h3>
        </div>
        <p style={{ fontSize: 10, color: sidebarTheme.mutedForeground, lineHeight: 1.5, margin: 0 }}>
          Verify structural adequacy and optimize member sizes for efficiency.
        </p>
        <div style={webModeNote}>
          Web mode: design checks, optimization, and reporting run in the host app.
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Check Design */}
        <div>
          <div style={labelSmall}>Check Design</div>
          <button
            type="button"
            style={{ ...buttonPrimary, ...buttonDisabled }}
            disabled
            title="Available in host app"
          >
            <Play size={12} />
            Check Design
          </button>
        </div>

        {/* Optimization */}
        <div>
          <div style={labelSmall}>Optimization</div>
          <button
            type="button"
            style={{ ...buttonSecondary, ...buttonDisabled }}
            disabled
            title="Available in host app"
          >
            <Sparkles size={12} />
            Optimize
          </button>
        </div>

        {/* Create Calculation Package */}
        <div>
          <div style={labelSmall}>Reporting</div>
          <button
            type="button"
            style={{ ...buttonOutline, ...buttonDisabled }}
            disabled
            title="Available in host app"
          >
            <FileText size={12} />
            Create Calculation Package
          </button>
        </div>
      </div>

      {/* Saved Optimization Options (empty state) */}
      <div>
        <button
          type="button"
          onClick={() => setShowSavedOptions((v) => !v)}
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
          aria-expanded={showSavedOptions}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {showSavedOptions ? (
              <ChevronDown size={12} style={{ color: sidebarTheme.mutedForeground }} />
            ) : (
              <ChevronRight size={12} style={{ color: sidebarTheme.mutedForeground }} />
            )}
            <Sparkles size={12} style={{ color: sidebarTheme.primary }} />
            <span>Optimization Options (0)</span>
          </div>
        </button>
        {showSavedOptions && (
          <div
            style={{
              padding: '8px 8px 12px',
              fontSize: 11,
              color: sidebarTheme.mutedForeground,
              borderLeft: border,
              marginLeft: 8,
            }}
          >
            No optimization options. Run Optimize in the host app.
          </div>
        )}
      </div>

      {/* Check Design Results (empty state) */}
      <div>
        <div style={{ ...sectionTitle }}>Check Design Results</div>
        <div
          style={{
            padding: 10,
            borderRadius: 6,
            background: `${sidebarTheme.accent}40`,
            border,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, marginBottom: 8 }}>
            <span style={{ color: sidebarTheme.mutedForeground }}>Total Beams</span>
            <span style={{ fontFamily: 'monospace' }}>—</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, marginBottom: 8 }}>
            <span style={{ color: 'oklch(0.6 0.15 145)' }}>Passing</span>
            <span style={{ fontFamily: 'monospace', color: 'oklch(0.6 0.15 145)' }}>—</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, marginBottom: 8 }}>
            <span style={{ color: 'oklch(0.6 0.2 25)' }}>Failing</span>
            <span style={{ fontFamily: 'monospace', color: 'oklch(0.6 0.2 25)' }}>—</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
              paddingTop: 8,
              borderTop: border,
            }}
          >
            <span style={{ color: sidebarTheme.mutedForeground }}>Max Utilization</span>
            <span style={{ fontFamily: 'monospace' }}>—</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {}}
          style={{ ...buttonOutline, marginTop: 8, height: 28, fontSize: 11 }}
          disabled
        >
          Clear Results
        </button>

        <button
          type="button"
          onClick={() => setShowResults((v) => !v)}
          style={{
            width: '100%',
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 8px',
            marginTop: 12,
            background: 'transparent',
            border: 'none',
            color: sidebarTheme.foreground,
            fontSize: 12,
            cursor: 'pointer',
            borderRadius: 6,
          }}
          aria-expanded={showResults}
        >
          <span>Beam Results (0)</span>
          {showResults ? (
            <ChevronDown size={12} style={{ color: sidebarTheme.mutedForeground }} />
          ) : (
            <ChevronRight size={12} style={{ color: sidebarTheme.mutedForeground }} />
          )}
        </button>
        {showResults && (
          <div
            style={{
              padding: 8,
              fontSize: 11,
              color: sidebarTheme.mutedForeground,
              maxHeight: 120,
              overflowY: 'auto',
            }}
          >
            No beam results. Run Check Design in the host app.
          </div>
        )}
      </div>

      {/* Optimization Results (empty state) */}
      <div>
        <div style={{ ...sectionTitle }}>Optimization Results</div>
        <div
          style={{
            padding: 10,
            borderRadius: 6,
            background: 'oklch(0.35 0.08 300 / 0.15)',
            border: '1px solid oklch(0.5 0.15 300 / 0.3)',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: 'oklch(0.75 0.12 300)', marginBottom: 8 }}>
            Optimization Results
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, marginBottom: 6 }}>
            <span style={{ color: sidebarTheme.mutedForeground }}>Total Beams</span>
            <span style={{ fontFamily: 'monospace' }}>—</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, marginBottom: 6 }}>
            <span style={{ color: sidebarTheme.mutedForeground }}>Changed</span>
            <span style={{ fontFamily: 'monospace', color: 'oklch(0.75 0.12 300)' }}>—</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
              paddingTop: 8,
              borderTop: '1px solid oklch(0.5 0.15 300 / 0.2)',
            }}
          >
            <span style={{ color: sidebarTheme.mutedForeground }}>Max Utilization</span>
            <span style={{ fontFamily: 'monospace' }}>—</span>
          </div>
        </div>
        <button
          type="button"
          style={{ ...buttonOutline, marginTop: 8, height: 28, fontSize: 11 }}
          disabled
        >
          Clear Results
        </button>
        <button
          type="button"
          onClick={() => setShowOptimizeResults((v) => !v)}
          style={{
            width: '100%',
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 8px',
            marginTop: 8,
            background: 'transparent',
            border: 'none',
            color: sidebarTheme.foreground,
            fontSize: 12,
            cursor: 'pointer',
            borderRadius: 6,
          }}
          aria-expanded={showOptimizeResults}
        >
          <span>Optimized Beams (0)</span>
          {showOptimizeResults ? (
            <ChevronDown size={12} style={{ color: sidebarTheme.mutedForeground }} />
          ) : (
            <ChevronRight size={12} style={{ color: sidebarTheme.mutedForeground }} />
          )}
        </button>
        {showOptimizeResults && (
          <div
            style={{
              padding: 8,
              fontSize: 11,
              color: sidebarTheme.mutedForeground,
              maxHeight: 120,
              overflowY: 'auto',
            }}
          >
            No optimized beams. Run Optimize in the host app.
          </div>
        )}
      </div>
    </div>
  );
}
