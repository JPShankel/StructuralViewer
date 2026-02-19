/**
 * Viewer Inspector Design Properties (external viewer)
 * Placeholder for the Design tab; full design properties require the main Hedral application.
 */

import React from 'react';
import { Activity } from 'lucide-react';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-styles';

const borderStyle = `1px solid ${sidebarTheme.borderSubtle}`;

export function ViewerInspectorDesignProperties() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        minHeight: 120,
        background: sidebarTheme.accentSoft,
        borderRadius: sidebarTheme.radius,
        border: borderStyle,
      }}
    >
      <Activity style={{ width: 32, height: 32, color: sidebarTheme.mutedForeground, marginBottom: 12 }} />
      <div style={{ fontSize: 12, fontWeight: 600, color: sidebarTheme.foreground, marginBottom: 4 }}>Design</div>
      <div style={{ fontSize: 11, color: sidebarTheme.mutedForeground, textAlign: 'center', lineHeight: 1.45 }}>
        Design properties (section, material, design results) are available in the full Hedral application.
      </div>
    </div>
  );
}
