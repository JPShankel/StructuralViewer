/**
 * Viewer Inspector Panel (external viewer)
 * Entity search, Components tab, Design tab. Selection from store or host-set.
 */

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Box, Search, X, Copy, Check, ArrowLeft, ArrowRight, Activity, Settings2 } from 'lucide-react';
import { useEcsStore } from '@/contexts/ECSContext';
import { useSelectionStore } from '@/stores/selection-store';
import { rowToInspectorEntity, type InspectorEntity } from '@/utils/entity-adapter';
import { getComponentRenderer } from './viewer-inspector-panel-component';
import { ViewerInspectorDesignProperties } from './viewer-inspector-design-properties';
import { InspectorProvider, useInspectorContext } from './InspectorContext';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-styles';

const MAX_HISTORY_SIZE = 100;
const borderStyle = `1px solid ${sidebarTheme.borderSubtle}`;

interface EntitySearchResult {
  applicationId: string;
  collectionName: string;
  componentNames: string[];
}

function ViewerInspectorPanelInner() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [backStack, setBackStack] = useState<string[]>([]);
  const [forwardStack, setForwardStack] = useState<string[]>([]);
  const [innerTab, setInnerTab] = useState<'components' | 'design'>('components');

  const selectedFromStore = useSelectionStore((s) => s.selected);
  const setSelected = useSelectionStore((s) => s.setSelected);
  const ecsStatus = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const { getEntityByApplicationId } = useInspectorContext();

  const searchableEntities: EntitySearchResult[] = useMemo(() => {
    const results: EntitySearchResult[] = [];
    for (const [applicationId, row] of Object.entries(entitiesByApplicationId)) {
      const entity = rowToInspectorEntity(row);
      results.push({
        applicationId,
        collectionName: row.type ?? 'Entity',
        componentNames: entity.componentNames,
      });
    }
    return results;
  }, [entitiesByApplicationId]);

  const filteredEntities = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase().trim();
    return searchableEntities
      .filter(
        (entity) =>
          entity.applicationId.toLowerCase().includes(query) ||
          entity.collectionName.toLowerCase().includes(query) ||
          entity.componentNames.some((name) => name.toLowerCase().includes(query))
      )
      .slice(0, 10);
  }, [searchQuery, searchableEntities]);

  const selectedEntity: InspectorEntity | null = useMemo(() => {
    if (!selectedApplicationId) return null;
    return getEntityByApplicationId(selectedApplicationId);
  }, [selectedApplicationId, getEntityByApplicationId]);

  const componentNames = selectedEntity?.componentNames ?? [];

  useEffect(() => {
    const id = selectedFromStore?.applicationId ?? null;
    if (id && id !== selectedApplicationId) {
      setSelectedApplicationId(id);
      setSearchQuery('');
    }
    if (!id && selectedApplicationId !== null) {
      setSelectedApplicationId(null);
      setSearchQuery('');
    }
  }, [selectedFromStore?.applicationId]);

  const handleEntitySelect = useCallback(
    (applicationId: string) => {
      if (selectedApplicationId && selectedApplicationId !== applicationId) {
        setBackStack((prev) => [selectedApplicationId, ...prev].slice(0, MAX_HISTORY_SIZE));
      }
      setForwardStack([]);
      setSelectedApplicationId(applicationId);
      setSearchQuery('');
      setSelected({ applicationId, meshKey: applicationId });
    },
    [selectedApplicationId, setSelected]
  );

  const handleBack = () => {
    if (backStack.length === 0) return;
    if (selectedApplicationId) {
      setForwardStack((prev) => [selectedApplicationId, ...prev].slice(0, MAX_HISTORY_SIZE));
    }
    const [previousId, ...rest] = backStack;
    setBackStack(rest);
    setSelectedApplicationId(previousId);
    setSearchQuery('');
    setSelected({ applicationId: previousId, meshKey: previousId });
  };

  const handleForward = () => {
    if (forwardStack.length === 0) return;
    if (selectedApplicationId) {
      setBackStack((prev) => [selectedApplicationId, ...prev].slice(0, MAX_HISTORY_SIZE));
    }
    const [nextId, ...rest] = forwardStack;
    setForwardStack(rest);
    setSelectedApplicationId(nextId);
    setSearchQuery('');
    setSelected({ applicationId: nextId, meshKey: nextId });
  };

  const handleClearSelection = () => {
    setSelectedApplicationId(null);
    setSearchQuery('');
    setSelected(null);
  };

  const handleCopyEntityData = async () => {
    if (!selectedEntity) return;
    try {
      const text = selectedEntity.jsonData || JSON.stringify({ applicationId: selectedEntity.applicationId, componentNames: selectedEntity.componentNames }, null, 2);
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy entity data:', err);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{ padding: '6px 6px 0', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={handleBack}
            disabled={backStack.length === 0}
            style={{
              height: 24,
              width: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 6,
              border: borderStyle,
              background: sidebarTheme.accentSoft,
              cursor: backStack.length === 0 ? 'not-allowed' : 'pointer',
              opacity: backStack.length === 0 ? 0.5 : 1,
              color: sidebarTheme.mutedForeground,
            }}
            title={backStack.length === 0 ? 'No back history' : 'Go back to previous entity'}
          >
            <ArrowLeft style={{ width: 12, height: 12 }} />
          </button>
          <div style={{ position: 'relative', flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', borderRadius: 6, border: borderStyle, background: sidebarTheme.accentSoft, overflow: 'hidden' }}>
              <Search style={{ position: 'absolute', left: 8, width: 12, height: 12, color: sidebarTheme.mutedForeground, pointerEvents: 'none' }} />
              <input
                type="text"
                placeholder="Search entities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  height: 24,
                  paddingLeft: 28,
                  paddingRight: 28,
                  background: 'transparent',
                  border: 'none',
                  fontSize: 9,
                  color: sidebarTheme.foreground,
                  outline: 'none',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: 6,
                    width: 12,
                    height: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    color: sidebarTheme.mutedForeground,
                  }}
                >
                  <X style={{ width: 10, height: 10 }} />
                </button>
              )}
            </div>
            {searchQuery && filteredEntities.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  zIndex: 50,
                  marginTop: 2,
                  left: 0,
                  right: 0,
                  background: sidebarTheme.background,
                  border: borderStyle,
                  borderRadius: 6,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                  maxHeight: 192,
                  overflowY: 'auto',
                }}
              >
                {filteredEntities.map((entity) => (
                  <button
                    key={entity.applicationId}
                    type="button"
                    onClick={() => handleEntitySelect(entity.applicationId)}
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      textAlign: 'left',
                      border: 'none',
                      borderBottom: borderStyle,
                      background: 'transparent',
                      cursor: 'pointer',
                      color: sidebarTheme.foreground,
                      fontSize: 9,
                    }}
                  >
                    <div style={{ fontFamily: 'ui-monospace, monospace' }}>{entity.applicationId.substring(0, 8)}...</div>
                    <div style={{ fontSize: 9, color: sidebarTheme.mutedForeground, marginTop: 2 }}>
                      {entity.collectionName} • {entity.componentNames.length} components
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleForward}
            disabled={forwardStack.length === 0}
            style={{
              height: 24,
              width: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 6,
              border: borderStyle,
              background: sidebarTheme.accentSoft,
              cursor: forwardStack.length === 0 ? 'not-allowed' : 'pointer',
              opacity: forwardStack.length === 0 ? 0.5 : 1,
              color: sidebarTheme.mutedForeground,
            }}
            title={forwardStack.length === 0 ? 'No forward history' : 'Go forward to next entity'}
          >
            <ArrowRight style={{ width: 12, height: 12 }} />
          </button>
        </div>

        {selectedEntity && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 8px',
              marginTop: 4,
              borderRadius: 6,
              background: sidebarTheme.accentSoft,
            }}
          >
            <span style={{ fontSize: 9, color: sidebarTheme.mutedForeground, textTransform: 'uppercase', letterSpacing: '0.05em' }}>selected entity:</span>
            <span style={{ fontSize: 9, fontFamily: 'ui-monospace, monospace', color: sidebarTheme.mutedForeground, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {selectedEntity.applicationId}
            </span>
            <button type="button" onClick={handleCopyEntityData} style={{ background: 'none', border: 'none', cursor: 'pointer', color: sidebarTheme.mutedForeground }} title="Copy entity data">
              {copied ? <Check style={{ width: 12, height: 12, color: '#22c55e' }} /> : <Copy style={{ width: 12, height: 12 }} />}
            </button>
            <button type="button" onClick={handleClearSelection} style={{ background: 'none', border: 'none', cursor: 'pointer', color: sidebarTheme.mutedForeground }}>
              <X style={{ width: 12, height: 12 }} />
            </button>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 6, padding: '6px 6px 0', flexShrink: 0 }}>
        <button
          type="button"
          onClick={() => setInnerTab('components')}
          style={{
            flex: 1,
            height: 28,
            fontSize: 9,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            border: borderStyle,
            borderRadius: 6,
            background: innerTab === 'components' ? sidebarTheme.accentSoft : sidebarTheme.background,
            color: innerTab === 'components' ? sidebarTheme.foreground : sidebarTheme.mutedForeground,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Settings2 style={{ width: 12, height: 12 }} /> Components
        </button>
        <button
          type="button"
          onClick={() => setInnerTab('design')}
          style={{
            flex: 1,
            height: 28,
            fontSize: 9,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            border: borderStyle,
            borderRadius: 6,
            background: innerTab === 'design' ? sidebarTheme.accentSoft : sidebarTheme.background,
            color: innerTab === 'design' ? sidebarTheme.foreground : sidebarTheme.mutedForeground,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Activity style={{ width: 12, height: 12 }} /> Design
        </button>
      </div>

      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', marginTop: 4 }}>
        {innerTab === 'components' && (
          <div style={{ height: '100%', overflowY: 'auto', padding: '8px 6px' }}>
            {ecsStatus !== 'ready' ? (
              <div style={{ padding: 12, fontSize: 12, color: sidebarTheme.mutedForeground }}>
                ECS is not ready yet ({ecsStatus}). Load a project to see entities.
              </div>
            ) : selectedEntity ? (
              componentNames.length === 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
                  <Box style={{ width: 32, height: 32, color: sidebarTheme.mutedForeground, marginBottom: 8 }} />
                  <div style={{ fontSize: 12, color: sidebarTheme.mutedForeground }}>No components</div>
                  <div style={{ fontSize: 10, color: sidebarTheme.mutedForeground, marginTop: 4 }}>This entity has no components</div>
                </div>
              ) : (
                componentNames.map((componentName) => {
                  const renderer = getComponentRenderer(componentName);
                  const rendered = renderer(selectedEntity, componentName, handleEntitySelect, getEntityByApplicationId);
                  return rendered ? <div key={componentName}>{rendered}</div> : null;
                })
              )
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
                <div style={{ padding: 24, borderRadius: 6, background: sidebarTheme.accentSoft, border: borderStyle }}>
                  <Box style={{ width: 32, height: 32, color: sidebarTheme.mutedForeground, marginBottom: 8, margin: '0 auto' }} />
                  <div style={{ fontSize: 12, color: sidebarTheme.mutedForeground }}>No selection</div>
                  <div style={{ fontSize: 10, color: sidebarTheme.mutedForeground, marginTop: 4 }}>Search for an entity or click one in the viewport</div>
                </div>
              </div>
            )}
          </div>
        )}
        {innerTab === 'design' && (
          <div style={{ height: '100%', overflowY: 'auto', padding: '8px 6px' }}>
            <ViewerInspectorDesignProperties />
          </div>
        )}
      </div>
    </div>
  );
}

export function ViewerInspectorPanel() {
  return (
    <InspectorProvider>
      <ViewerInspectorPanelInner />
    </InspectorProvider>
  );
}
