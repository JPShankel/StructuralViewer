/**
 * Viewer Inspector Panel Component Property - Displays a label-value pair with optional unit
 * Handles special cases: ISO dates (relative time), UUIDs (expand inline), and hex colors (color box with copy)
 */

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { validate as isUuid } from 'uuid';
import {
  formatDistanceToNow,
  isHexColor,
  isIsoDateString,
  shouldAutoExpandUuid,
} from '@/utils/ecs-component-property-utils';
import { CopyButton } from '../copy-button';
import { Text } from '../value-text';
import { useInspectorContext } from './inspector-context';
import { getComponentRenderer } from './viewer-inspector-panel-component';
import styles from './right-sidebar.module.css';

interface ViewerInspectorPanelComponentPropertyProps {
  label: string;
  value: string | number;
  unit?: string;
  onEntitySelect?: (applicationId: string) => void;
}

function PropertyRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.propertyRow}>
      <div className={styles.propertyLabel}>{label}</div>
      <div className={styles.propertyValue}>{children}</div>
    </div>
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
        <Text title={`Entity ${applicationId}`}>
          <span className={styles.mutedSpan}>{applicationId}</span>
          {unit && <span className={styles.unitSpan}>{unit}</span>}
        </Text>
      </PropertyRow>
    );
  }

  if (!isExpandable) {
    return (
      <PropertyRow label={label}>
        <Text title={applicationId}>
          {applicationId}
          {unit && <span className={styles.unitSpan}>{unit}</span>}
        </Text>
      </PropertyRow>
    );
  }

  if (autoExpand) {
    return (
      <div className={styles.uuidRowBorder}>
        <PropertyRow label={label}>
          <Text title={applicationId}>
            {applicationId}
            {unit && <span className={styles.unitSpan}>{unit}</span>}
          </Text>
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
          <Text title={applicationId}>{applicationId}</Text>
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
          <Text title={valueString}>{valueString}</Text>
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
      <Text mono={!isFormattedDate} title={valueString}>
        {displayValue}
        {unit && <span className={styles.unitSpan}>{unit}</span>}
      </Text>
    </PropertyRow>
  );
}
