import React from 'react';
import { Plus } from 'lucide-react';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

const border = `1px solid ${sidebarTheme.borderSubtle}`;
const borderStrong = `1px solid ${sidebarTheme.borderStrong}`;

const webModeNote: React.CSSProperties = {
  fontSize: 10,
  color: sidebarTheme.mutedForeground,
  marginBottom: 8,
  padding: '6px 8px',
  borderRadius: 6,
  background: sidebarTheme.accent,
  border: borderStrong,
};

/**
 * Built-in Renders tab for the left sidebar (web / standalone mode).
 * Matches the full Renders tab UI presentation; generative render creation
 * and list are stubbed (unavailable without host app and render API).
 */
export function RendersTab() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 0 }}>
      <div style={webModeNote}>
        Web mode: generative renders run in the host app.
      </div>

      {/* Header - matches GenerativeRenderTab */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '0 8px 0 8px',
          height: 32,
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: sidebarTheme.mutedForeground,
            flexShrink: 0,
          }}
        >
          Renders
        </span>
        <div style={{ flex: 1, minWidth: 0 }} />
        <button
          type="button"
          style={{
            width: 28,
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            borderRadius: 6,
            color: sidebarTheme.mutedForeground,
            cursor: 'not-allowed',
            opacity: 0.6,
          }}
          disabled
          title="Create new render (available in host app)"
          aria-label="Create new render"
        >
          <Plus size={16} />
        </button>
      </div>

      {/* List area - empty state */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          marginTop: 4,
          padding: 8,
          overflow: 'auto',
        }}
      >
        <div
          style={{
            fontSize: 12,
            color: sidebarTheme.mutedForeground,
            textAlign: 'center',
            padding: '32px 8px',
          }}
        >
          No renders yet. Click the + button to generate your first render.
        </div>
      </div>
    </div>
  );
}
