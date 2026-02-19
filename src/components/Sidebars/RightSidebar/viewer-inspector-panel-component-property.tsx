/**
 * Viewer Inspector Panel Component Property - Displays a label-value pair with optional unit
 * Handles special cases: ISO dates (relative time), UUIDs (expand inline), and hex colors (color box with copy)
 */

import React, { useMemo, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { ChevronDown, ChevronRight, Copy, Check } from 'lucide-react';
import { useInspectorContext } from './InspectorContext';
import { getComponentRenderer } from './viewer-inspector-panel-component';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-styles';

interface ViewerInspectorPanelComponentPropertyProps {
  label: string;
  value: string | number;
  unit?: string;
  onEntitySelect?: (applicationId: string) => void;
}

function isIsoDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return false;
  const date = new Date(value);
  if (isNaN(date.getTime())) return false;
  if (value.includes('T') && !/T\d{2}:\d{2}:\d{2}/.test(value)) return false;
  return true;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{3}$|^#[0-9a-f]{6}$/i.test(value);
}

const borderStyle = `1px solid ${sidebarTheme.borderSubtle}`;

function PropertyRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '4px 8px',
        borderBottom: borderStyle,
        fontSize: 10,
        color: sidebarTheme.mutedForeground,
      }}
    >
      <div style={{ flex: '0 0 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</div>
      <div style={{ marginLeft: 'auto', minWidth: 0, flex: 1, display: 'flex', justifyContent: 'flex-end' }}>{children}</div>
    </div>
  );
}

function ValueText({ children, mono = true, title }: { children: React.ReactNode; mono?: boolean; title?: string }) {
  return (
    <div
      style={{
        fontFamily: mono ? 'ui-monospace, monospace' : 'inherit',
        fontSize: 10,
        color: sidebarTheme.foreground,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
      title={title}
    >
      {children}
    </div>
  );
}

function CopyButton({ copied, onClick }: { copied: boolean; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        marginLeft: 'auto',
        height: 20,
        width: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 4,
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        color: copied ? sidebarTheme.primary : sidebarTheme.mutedForeground,
      }}
      title={copied ? 'Copied!' : 'Copy value'}
    >
      {copied ? <Check style={{ width: 12, height: 12 }} /> : <Copy style={{ width: 12, height: 12 }} />}
    </button>
  );
}

function shouldAutoExpandUuid(label: string): boolean {
  const l = label.trim().toLowerCase();
  return (
    l === 'profile entity id' ||
    l.endsWith(' profile entity id') ||
    l === 'material entity id' ||
    l.endsWith(' material entity id')
  );
}

function UuidInlineEntityRow({
  label,
  applicationId,
  unit,
}: {
  label: string;
  applicationId: string;
  unit?: string;
}) {
  const { getEntityByApplicationId } = useInspectorContext();
  const autoExpand = shouldAutoExpandUuid(label);
  const [open, setOpen] = useState(autoExpand);
  const entity = useMemo(() => getEntityByApplicationId(applicationId), [applicationId, getEntityByApplicationId]);
  const componentNames = entity?.componentNames ?? [];
  const isExpandable = componentNames.length > 0;

  const content = useMemo(() => {
    if ((!autoExpand && !open) || !entity) return null;
    return (
      <div style={{ paddingLeft: 16, paddingRight: 4, paddingTop: 4, paddingBottom: 4 }}>
        {componentNames.map((componentName) => {
          const renderer = getComponentRenderer(componentName);
          const rendered = renderer(entity, componentName, undefined, getEntityByApplicationId);
          return rendered ? <div key={componentName}>{rendered}</div> : null;
        })}
      </div>
    );
  }, [autoExpand, open, entity, componentNames, getEntityByApplicationId]);

  if (!entity) {
    return (
      <PropertyRow label={label}>
        <ValueText title={`Entity ${applicationId}`}>
          <span style={{ color: sidebarTheme.mutedForeground }}>{applicationId}</span>
          {unit && <span style={{ fontSize: 10, color: sidebarTheme.mutedForeground, marginLeft: 4 }}>{unit}</span>}
        </ValueText>
      </PropertyRow>
    );
  }

  if (!isExpandable) {
    return (
      <PropertyRow label={label}>
        <ValueText title={applicationId}>
          {applicationId}
          {unit && <span style={{ fontSize: 10, color: sidebarTheme.mutedForeground, marginLeft: 4 }}>{unit}</span>}
        </ValueText>
      </PropertyRow>
    );
  }

  if (autoExpand) {
    return (
      <div style={{ borderBottom: borderStyle }}>
        <PropertyRow label={label}>
          <ValueText title={applicationId}>
            {applicationId}
            {unit && <span style={{ fontSize: 10, color: sidebarTheme.mutedForeground, marginLeft: 4 }}>{unit}</span>}
          </ValueText>
        </PropertyRow>
        {content}
      </div>
    );
  }

  return (
    <div style={{ borderBottom: borderStyle }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8, padding: '4px 8px' }}>
        <div style={{ fontSize: 10, color: sidebarTheme.mutedForeground, overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 4, textAlign: 'left', background: 'none', border: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer' }}
          title={open ? 'Collapse' : 'Expand'}
        >
          {open ? (
            <ChevronDown style={{ width: 14, height: 14, color: sidebarTheme.mutedForeground, flexShrink: 0 }} />
          ) : (
            <ChevronRight style={{ width: 14, height: 14, color: sidebarTheme.mutedForeground, flexShrink: 0 }} />
          )}
          <ValueText title={applicationId}>{applicationId}</ValueText>
          {unit && <span style={{ fontSize: 10, color: sidebarTheme.mutedForeground, flexShrink: 0 }}>{unit}</span>}
        </button>
      </div>
      {open && content}
    </div>
  );
}

export function ViewerInspectorPanelComponentProperty({
  label,
  value,
  unit,
}: ViewerInspectorPanelComponentPropertyProps) {
  const [copied, setCopied] = useState(false);
  const valueString = String(value);
  const isIsoDate = typeof value === 'string' && isIsoDateString(valueString);
  const isUuidValue = typeof value === 'string' && isUuid(valueString);
  const isHexColorValue = typeof value === 'string' && isHexColor(valueString);

  let displayValue: React.ReactNode = value;
  let isFormattedDate = false;

  if (isIsoDate) {
    try {
      const date = new Date(valueString);
      displayValue = formatDistanceToNow(date, { addSuffix: true });
      isFormattedDate = true;
    } catch {
      displayValue = value;
    }
  }

  if (isHexColorValue) {
    const handleCopy = async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(valueString);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy color:', err);
      }
    };
    return (
      <PropertyRow label={label}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: 2,
              border: borderStyle,
              background: sidebarTheme.background,
              flexShrink: 0,
              backgroundColor: valueString,
            }}
            title={`Color: ${valueString}`}
          />
          <ValueText title={valueString}>{valueString}</ValueText>
          <CopyButton copied={copied} onClick={handleCopy} />
          {unit && <span style={{ fontSize: 10, color: sidebarTheme.mutedForeground, flexShrink: 0 }}>{unit}</span>}
        </div>
      </PropertyRow>
    );
  }

  if (isUuidValue) {
    return <UuidInlineEntityRow label={label} applicationId={valueString} unit={unit} />;
  }

  return (
    <PropertyRow label={label}>
      <ValueText mono={!isFormattedDate} title={valueString}>
        {displayValue}
        {unit && <span style={{ fontSize: 10, color: sidebarTheme.mutedForeground, marginLeft: 4 }}>{unit}</span>}
      </ValueText>
    </PropertyRow>
  );
}
