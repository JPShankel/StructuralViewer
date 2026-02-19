/**
 * Viewer Inspector Panel Component Section - Collapsible section for component properties
 * Flat "property tree" style + lazy render on expand
 */

import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-styles';

interface ViewerInspectorPanelComponentSectionProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}

const borderStyle = `1px solid ${sidebarTheme.borderSubtle}`;

export function ViewerInspectorPanelComponentSection({
  title,
  icon,
  children,
  defaultOpen = false,
  actions,
  meta,
}: ViewerInspectorPanelComponentSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          height: 32,
          padding: '0 8px',
          borderBottom: borderStyle,
          cursor: 'pointer',
        }}
      >
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flex: 1,
            minWidth: 0,
            textAlign: 'left',
            background: 'none',
            border: 'none',
            color: 'inherit',
            font: 'inherit',
            cursor: 'pointer',
          }}
        >
          {isOpen ? (
            <ChevronDown style={{ width: 14, height: 14, color: sidebarTheme.mutedForeground, flexShrink: 0 }} />
          ) : (
            <ChevronRight style={{ width: 14, height: 14, color: sidebarTheme.mutedForeground, flexShrink: 0 }} />
          )}
          <span style={{ flexShrink: 0 }}>{icon}</span>
          <span
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 11,
              fontWeight: 500,
              color: sidebarTheme.foreground,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {title}
          </span>
        </button>
        {meta != null && (
          <div
            style={{
              minWidth: 0,
              maxWidth: '45%',
              fontSize: 10,
              fontFamily: 'ui-monospace, monospace',
              color: sidebarTheme.mutedForeground,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {meta}
          </div>
        )}
        {actions != null && (
          <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
            {actions}
          </div>
        )}
      </div>
      {isOpen && (
        <div style={{ paddingLeft: 16, paddingRight: 4, paddingTop: 4, paddingBottom: 4 }}>
          {children}
        </div>
      )}
    </div>
  );
}
