/**
 * Viewer Inspector Panel Component
 * Default renderer for all ECS components (no BuildingShell custom UI in external viewer).
 */

import React, { useState } from 'react';
import { Box, Copy, Check } from 'lucide-react';
import type { InspectorEntity } from '@/utils/entity-adapter';
import { ViewerInspectorPanelComponentSection } from './viewer-inspector-panel-component-section';
import { ViewerInspectorPanelComponentProperty } from './viewer-inspector-panel-component-property';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-styles';

const borderStyle = `1px solid ${sidebarTheme.borderSubtle}`;

export function formatComponentName(componentName: string): string {
  // Use short type name (e.g. BeamComponent) when given a full .NET path
  let base = componentName.includes('.') ? componentName.slice(componentName.lastIndexOf('.') + 1) : componentName;
  let name = base.replace(/Component$/, '').trim();
  if (name === name.toUpperCase() && name.length > 1) {
    const commonSuffixes = ['TAG', 'PARAMETERS', 'HAZARD', 'SETTINGS', 'DEFINITION', 'COMPONENT'];
    for (const suffix of commonSuffixes) {
      if (name.endsWith(suffix) && name.length > suffix.length) {
        const prefix = name.slice(0, -suffix.length);
        name = `${prefix} ${suffix}`;
        break;
      }
    }
    if (name === name.toUpperCase()) {
      name = name.replace(/([A-Z]{3,})([A-Z]{2,})/g, '$1 $2');
    }
    name = name.toLowerCase();
  } else {
    name = name.replace(/([a-z])([A-Z])/g, '$1 $2');
  }
  return name
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
    .trim();
}

function formatPropertyLabel(key: string): string {
  if (key.startsWith('$')) return '';
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase()).trim();
}

function formatPropertyValue(value: unknown): string | number {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return value;
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

function LongStringOrObjectProperty({
  label,
  value,
  displayString,
  isLongString,
  isObject,
  onEntitySelect,
}: {
  label: string;
  value: string | number;
  displayString: string;
  isLongString: boolean;
  isObject: boolean;
  onEntitySelect?: (applicationId: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  if (isLongString || isObject) {
    return (
      <div style={{ paddingTop: 2, paddingBottom: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <div style={{ fontSize: 10, color: sidebarTheme.mutedForeground }}>{label}</div>
          <button
            type="button"
            onClick={handleCopy}
            style={{
              height: 16,
              width: 16,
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
            {copied ? <Check style={{ width: 10, height: 10 }} /> : <Copy style={{ width: 10, height: 10 }} />}
          </button>
        </div>
        <div
          style={{
            fontSize: 10,
            fontFamily: 'ui-monospace, monospace',
            color: sidebarTheme.foreground,
            background: sidebarTheme.accentSoft,
            border: borderStyle,
            borderRadius: 6,
            padding: 8,
            maxHeight: 128,
            minHeight: 32,
            overflowY: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {displayString || '(empty)'}
        </div>
      </div>
    );
  }

  return <ViewerInspectorPanelComponentProperty label={label} value={value} onEntitySelect={onEntitySelect} />;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function isReferenceOnlyComponent(entries: [string, unknown][]): boolean {
  if (entries.length !== 1) return false;
  const [key, value] = entries[0];
  const normalized = key.replace(/\s/g, '');
  if (!/entityid$/i.test(normalized)) return false;
  if (typeof value !== 'string') return false;
  return isUuid(value);
}

const BoxIcon = <Box style={{ width: 12, height: 12 }} />;

export function renderDefaultComponent(
  entity: InspectorEntity,
  componentName: string,
  onEntitySelect: ((applicationId: string) => void) | undefined,
  getEntityByApplicationId: (applicationId: string) => InspectorEntity | null
): React.ReactNode {
  const component = entity.getComponent(componentName);
  if (!component) return null;

  const entries = Object.entries(component as Record<string, unknown>).filter(([key]) => !key.startsWith('$'));

  if (isReferenceOnlyComponent(entries)) {
    const [, rawId] = entries[0];
    const refId = String(rawId);

    if (refId === entity.applicationId) {
      return (
        <ViewerInspectorPanelComponentSection
          title={formatComponentName(componentName)}
          icon={BoxIcon}
          defaultOpen={false}
          meta={refId}
        >
          <div style={{ fontSize: 10, color: sidebarTheme.mutedForeground, padding: '4px 0' }}>Referenced entity is self</div>
        </ViewerInspectorPanelComponentSection>
      );
    }

    const referenced = getEntityByApplicationId(refId);
    const referencedNames = referenced?.componentNames ?? [];

    return (
      <ViewerInspectorPanelComponentSection
        title={formatComponentName(componentName)}
        icon={BoxIcon}
        defaultOpen={false}
        meta={refId}
      >
        {!referenced ? (
          <div style={{ fontSize: 10, color: sidebarTheme.mutedForeground, padding: '4px 0' }}>Referenced entity not found in ECS</div>
        ) : referencedNames.length === 0 ? (
          <div style={{ fontSize: 10, color: sidebarTheme.mutedForeground, padding: '4px 0' }}>Referenced entity has no components</div>
        ) : (
          referencedNames.map((childName) => {
            const renderer = getComponentRenderer(childName);
            const rendered = renderer(referenced, childName, onEntitySelect, getEntityByApplicationId);
            return rendered ? <div key={childName}>{rendered}</div> : null;
          })
        )}
      </ViewerInspectorPanelComponentSection>
    );
  }

  if (entries.length === 0) {
    return (
      <ViewerInspectorPanelComponentSection title={formatComponentName(componentName)} icon={BoxIcon} defaultOpen={false}>
        <div style={{ fontSize: 10, color: sidebarTheme.mutedForeground, padding: '4px 0' }}>No properties</div>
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {entries.map(([index, value]) => {
          const indexedComponent = value as Record<string, unknown>;
          const indexedEntries = Object.entries(indexedComponent).filter(([key]) => !key.startsWith('$'));

          if (indexedEntries.length === 0) {
            return (
              <ViewerInspectorPanelComponentSection
                key={index}
                title={`${formatComponentName(componentName)} [${index}]`}
                icon={BoxIcon}
                defaultOpen={false}
              >
                <div style={{ fontSize: 10, color: sidebarTheme.mutedForeground, padding: '4px 0' }}>No properties</div>
              </ViewerInspectorPanelComponentSection>
            );
          }

          return (
            <ViewerInspectorPanelComponentSection
              key={index}
              title={`${formatComponentName(componentName)} [${index}]`}
              icon={BoxIcon}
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
    <ViewerInspectorPanelComponentSection title={formatComponentName(componentName)} icon={BoxIcon} defaultOpen={false}>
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

export function getComponentRenderer(componentName: string): (
  entity: InspectorEntity,
  componentName: string,
  onEntitySelect: ((applicationId: string) => void) | undefined,
  getEntityByApplicationId: (applicationId: string) => InspectorEntity | null
) => React.ReactNode {
  return renderDefaultComponent;
}
