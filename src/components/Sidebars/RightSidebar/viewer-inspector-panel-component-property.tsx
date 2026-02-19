/**
 * Viewer Inspector Panel Component Property - Displays a label-value pair with optional unit
 * Handles special cases: ISO dates (relative time), UUIDs (expand inline), and hex colors (color box with copy)
 */

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { CopyButton } from '../copy-button';
import { useInspectorContext } from './inspector-context';
import { getComponentRenderer } from './viewer-inspector-panel-component';
import styles from './right-sidebar.module.css';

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

/** Simple "X ago" relative time; avoids date-fns dependency. */
function formatDistanceToNow(date: Date, options?: { addSuffix?: boolean }): string {
  const now = Date.now();
  const diffMs = now - date.getTime();
  const absSec = Math.floor(Math.abs(diffMs) / 1000);
  const absMin = Math.floor(absSec / 60);
  const absHour = Math.floor(absMin / 60);
  const absDay = Math.floor(absHour / 24);
  let label: string;
  if (absSec < 60) label = 'less than a minute';
  else if (absMin < 60) label = absMin === 1 ? '1 minute' : `${absMin} minutes`;
  else if (absHour < 24) label = absHour === 1 ? '1 hour' : `${absHour} hours`;
  else if (absDay < 30) label = absDay === 1 ? '1 day' : `${absDay} days`;
  else label = 'over a month ago';
  return options?.addSuffix !== false ? (diffMs >= 0 ? `${label} ago` : `in ${label}`) : label;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{3}$|^#[0-9a-f]{6}$/i.test(value);
}

function PropertyRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.propertyRow}>
      <div className={styles.propertyLabel}>{label}</div>
      <div className={styles.propertyValue}>{children}</div>
    </div>
  );
}

function ValueText({ children, mono = true, title }: { children: React.ReactNode; mono?: boolean; title?: string }) {
  return (
    <div className={mono ? styles.valueText : styles.valueTextInherit} title={title}>
      {children}
    </div>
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
      <div className={styles.inlineExpandBody}>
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
          <span className={styles.mutedSpan}>{applicationId}</span>
          {unit && <span className={styles.unitSpan}>{unit}</span>}
        </ValueText>
      </PropertyRow>
    );
  }

  if (!isExpandable) {
    return (
      <PropertyRow label={label}>
        <ValueText title={applicationId}>
          {applicationId}
          {unit && <span className={styles.unitSpan}>{unit}</span>}
        </ValueText>
      </PropertyRow>
    );
  }

  if (autoExpand) {
    return (
      <div className={styles.uuidRowBorder}>
        <PropertyRow label={label}>
          <ValueText title={applicationId}>
            {applicationId}
            {unit && <span className={styles.unitSpan}>{unit}</span>}
          </ValueText>
        </PropertyRow>
        {content}
      </div>
    );
  }

  return (
    <div className={styles.uuidRowBorder}>
      <div className={styles.uuidExpandRow}>
        <div className={styles.uuidExpandLabel}>{label}</div>
        <button
          type="button"
          className={styles.uuidExpandTrigger}
          onClick={() => setOpen((v) => !v)}
          title={open ? 'Collapse' : 'Expand'}
        >
          {open ? <ChevronDown className={styles.chevron} /> : <ChevronRight className={styles.chevron} />}
          <ValueText title={applicationId}>{applicationId}</ValueText>
          {unit && <span className={styles.unitSpanShrink}>{unit}</span>}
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
    return (
      <PropertyRow label={label}>
        <div className={styles.colorRow}>
          <div className={styles.colorSwatch} style={{ backgroundColor: valueString }} title={`Color: ${valueString}`} />
          <ValueText title={valueString}>{valueString}</ValueText>
          <CopyButton value={valueString} label={label} variant="icon" />
          {unit && <span className={styles.unitSpanShrink}>{unit}</span>}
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
        {unit && <span className={styles.unitSpan}>{unit}</span>}
      </ValueText>
    </PropertyRow>
  );
}
