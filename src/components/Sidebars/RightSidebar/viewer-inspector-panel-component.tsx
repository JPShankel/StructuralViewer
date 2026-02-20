/**
 * Viewer Inspector Panel Component
 * Default renderer for all ECS components (no BuildingShell custom UI in external viewer).
 */

import React from 'react';
import { Box } from 'lucide-react';
import type { InspectorEntity } from '@/utils/entity-adapter';
import { isReferenceOnlyComponent } from '@/utils/ecs-component-property-utils';
import { formatComponentName, formatPropertyLabel, formatPropertyValue } from '@/utils/inspector-format-utils';
import { LongStringOrObjectProperty } from '../long-string-or-object-property';
import { ViewerInspectorPanelComponentSection } from './viewer-inspector-panel-component-section';
import { ViewerInspectorPanelComponentProperty } from './viewer-inspector-panel-component-property';
import styles from './viewer-inspector-panel-component.module.css';

export function renderDefaultComponent(
  entity: InspectorEntity,
  componentName: string,
  onEntitySelect: ((applicationId: string) => void) | undefined,
  getEntityByApplicationId: (applicationId: string) => InspectorEntity | null,
  visited?: Set<string>
): React.ReactNode {
  const component = entity.getComponent(componentName);
  if (!component) return null;

  const entries = Object.entries(component as Record<string, unknown>).filter(([key]) => !key.startsWith('$'));

  if (isReferenceOnlyComponent(entries)) {
    const [, rawId] = entries[0];
    const refId = String(rawId);

    // Track visited entity IDs to detect cycles (A → B → A, etc.)
    const visitedSet = visited ?? new Set<string>();
    visitedSet.add(entity.applicationId);

    if (refId === entity.applicationId) {
      return (
        <ViewerInspectorPanelComponentSection
          title={formatComponentName(componentName)}
          icon={<Box className={styles.iconSm} />}
          defaultOpen={false}
          meta={refId}
        >
          <div className={styles.mutedText}>Referenced entity is self</div>
        </ViewerInspectorPanelComponentSection>
      );
    }

    if (visitedSet.has(refId)) {
      return (
        <ViewerInspectorPanelComponentSection
          title={formatComponentName(componentName)}
          icon={<Box className={styles.iconSm} />}
          defaultOpen={false}
          meta={refId}
        >
          <div className={styles.mutedText}>Circular reference detected</div>
        </ViewerInspectorPanelComponentSection>
      );
    }

    const referenced = getEntityByApplicationId(refId);
    const referencedNames = referenced?.componentNames ?? [];

    return (
      <ViewerInspectorPanelComponentSection
        title={formatComponentName(componentName)}
        icon={<Box className={styles.iconSm} />}
        defaultOpen={false}
        meta={refId}
      >
        {!referenced ? (
          <div className={styles.mutedText}>Referenced entity not found in ECS</div>
        ) : referencedNames.length === 0 ? (
          <div className={styles.mutedText}>Referenced entity has no components</div>
        ) : (
          referencedNames.map((childName) => {
            const rendered = renderDefaultComponent(referenced, childName, onEntitySelect, getEntityByApplicationId, visitedSet);
            return rendered ? <div key={childName}>{rendered}</div> : null;
          })
        )}
      </ViewerInspectorPanelComponentSection>
    );
  }

  if (entries.length === 0) {
    return (
      <ViewerInspectorPanelComponentSection title={formatComponentName(componentName)} icon={<Box className={styles.iconSm} />} defaultOpen={false}>
        <div className={styles.mutedText}>No properties</div>
      </ViewerInspectorPanelComponentSection>
    );
  }

  const allKeysAreNumeric = entries.every(([key]) => /^\d+$/.test(key));
  const allValuesAreObjects = entries.every(
    ([, value]) => typeof value === 'object' && value !== null && !Array.isArray(value)
  );
  const isComponentSet = allKeysAreNumeric && allValuesAreObjects && entries.length > 0;

  if (isComponentSet) {
    return (
      <div className={styles.componentSetColumn}>
        {entries.map(([index, value]) => {
          const indexedComponent = value as Record<string, unknown>;
          const indexedEntries = Object.entries(indexedComponent).filter(([key]) => !key.startsWith('$'));

          if (indexedEntries.length === 0) {
            return (
              <ViewerInspectorPanelComponentSection
                key={index}
                title={`${formatComponentName(componentName)} [${index}]`}
                icon={<Box className={styles.iconSm} />}
                defaultOpen={false}
              >
                <div className={styles.mutedText}>No properties</div>
              </ViewerInspectorPanelComponentSection>
            );
          }

          return (
            <ViewerInspectorPanelComponentSection
              key={index}
              title={`${formatComponentName(componentName)} [${index}]`}
              icon={<Box className={styles.iconSm} />}
              defaultOpen={false}
            >
              {indexedEntries.map(([key, value]) => {
                const label = formatPropertyLabel(key);
                if (!label) return null;
                const displayValue = formatPropertyValue(value);
                const isLongString = typeof value === 'string' && value.length > 100;
                const isObject = typeof value === 'object' && value !== null;
                const displayString = String(displayValue);

                if (displayString === '—' || displayString === '' || displayString === '{}' || displayString === '[]') {
                  return (
                    <div key={key}>
                      <ViewerInspectorPanelComponentProperty label={label} value={displayString || '—'} onEntitySelect={onEntitySelect} />
                    </div>
                  );
                }
                return (
                  <LongStringOrObjectProperty
                    key={key}
                    label={label}
                    value={displayValue}
                    displayString={displayString}
                    isLongString={isLongString}
                    isObject={isObject}
                    onEntitySelect={onEntitySelect}
                  />
                );
              })}
            </ViewerInspectorPanelComponentSection>
          );
        })}
      </div>
    );
  }

  return (
    <ViewerInspectorPanelComponentSection title={formatComponentName(componentName)} icon={<Box className={styles.iconSm} />} defaultOpen={false}>
      {entries.map(([key, value]) => {
        const label = formatPropertyLabel(key);
        if (!label) return null;
        const displayValue = formatPropertyValue(value);
        const isLongString = typeof value === 'string' && value.length > 100;
        const isObject = typeof value === 'object' && value !== null;
        const displayString = String(displayValue);

        if (displayString === '—' || displayString === '' || displayString === '{}' || displayString === '[]') {
          return (
            <div key={key}>
              <ViewerInspectorPanelComponentProperty label={label} value={displayString || '—'} onEntitySelect={onEntitySelect} />
            </div>
          );
        }
        return (
          <LongStringOrObjectProperty
            key={key}
            label={label}
            value={displayValue}
            displayString={displayString}
            isLongString={isLongString}
            isObject={isObject}
            onEntitySelect={onEntitySelect}
          />
        );
      })}
    </ViewerInspectorPanelComponentSection>
  );
}
