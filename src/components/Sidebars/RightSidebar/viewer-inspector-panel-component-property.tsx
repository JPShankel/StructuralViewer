/**
 * Viewer Inspector Panel Component Property - Displays a label-value pair with optional unit
 * Handles special cases: ISO dates (relative time), UUIDs (expand inline), and hex colors (color box with copy)
 */

import React from 'react';
import { validate as isUuid } from 'uuid';
import {
  formatDistanceToNow,
  isHexColor,
  isIsoDateString,
} from '@/utils/ecs-component-property-utils';
import { CopyButton } from '../copy-button';
import { Text } from '../value-text';
import { UuidInlineEntityRow } from './uuid-inline-entity-row';
import styles from './viewer-inspector-panel-component-property.module.css';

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

export function ViewerInspectorPanelComponentProperty({
  label,
  value,
  unit,
  onEntitySelect,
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
    return (
      <UuidInlineEntityRow
        label={label}
        applicationId={valueString}
        unit={unit}
        onEntitySelect={onEntitySelect}
        renderPropertyRow={(rowLabel, rowChildren) => (
          <PropertyRow label={rowLabel}>{rowChildren}</PropertyRow>
        )}
      />
    );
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
