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
import styles from './right-sidebar.module.css';

const MAX_HISTORY_SIZE = 100;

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
    <div className={styles.inspectorRoot}>
      <div className={styles.inspectorToolbar}>
        <div className={styles.inspectorNavRow}>
          <button
            type="button"
            className={styles.navButton}
            onClick={handleBack}
            disabled={backStack.length === 0}
            title={backStack.length === 0 ? 'No back history' : 'Go back to previous entity'}
          >
            <ArrowLeft className={styles.iconSm} />
          </button>
          <div className={styles.searchWrap}>
            <div className={styles.searchBox}>
              <Search className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search entities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
              {searchQuery && (
                <button type="button" className={styles.searchClear} onClick={() => setSearchQuery('')}>
                  <X className={styles.icon10} />
                </button>
              )}
            </div>
            {searchQuery && filteredEntities.length > 0 && (
              <div className={styles.dropdown}>
                {filteredEntities.map((entity) => (
                  <button
                    key={entity.applicationId}
                    type="button"
                    className={styles.dropdownItem}
                    onClick={() => handleEntitySelect(entity.applicationId)}
                  >
                    <div className={styles.dropdownItemId}>{entity.applicationId.substring(0, 8)}...</div>
                    <div className={styles.dropdownItemMeta}>
                      {entity.collectionName} • {entity.componentNames.length} components
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            className={styles.navButton}
            onClick={handleForward}
            disabled={forwardStack.length === 0}
            title={forwardStack.length === 0 ? 'No forward history' : 'Go forward to next entity'}
          >
            <ArrowRight className={styles.iconSm} />
          </button>
        </div>

        {selectedEntity && (
          <div className={styles.selectedBar}>
            <span className={styles.selectedLabel}>selected entity:</span>
            <span className={styles.selectedId}>{selectedEntity.applicationId}</span>
            <button type="button" className={styles.iconButton} onClick={handleCopyEntityData} title="Copy entity data">
              {copied ? <Check className={`${styles.iconSm} ${styles.iconButtonSuccess}`} /> : <Copy className={styles.iconSm} />}
            </button>
            <button type="button" className={styles.iconButton} onClick={handleClearSelection}>
              <X className={styles.iconSm} />
            </button>
          </div>
        )}
      </div>

      <div className={styles.innerTabs}>
        <button
          type="button"
          className={`${styles.innerTab} ${innerTab === 'components' ? styles.innerTabActive : ''}`.trim()}
          onClick={() => setInnerTab('components')}
        >
          <Settings2 className={styles.iconSm} /> Components
        </button>
        <button
          type="button"
          className={`${styles.innerTab} ${innerTab === 'design' ? styles.innerTabActive : ''}`.trim()}
          onClick={() => setInnerTab('design')}
        >
          <Activity className={styles.iconSm} /> Design
        </button>
      </div>

      <div className={styles.tabContent}>
        {innerTab === 'components' && (
          <div className={styles.tabScroll}>
            {ecsStatus !== 'ready' ? (
              <div className={styles.ecsNotReady}>
                ECS is not ready yet ({ecsStatus}). Load a project to see entities.
              </div>
            ) : selectedEntity ? (
              componentNames.length === 0 ? (
                <div className={styles.emptyState}>
                  <Box className={styles.emptyIcon} />
                  <div className={styles.emptyTitle}>No components</div>
                  <div className={styles.emptySub}>This entity has no components</div>
                </div>
              ) : (
                componentNames.map((componentName) => {
                  const renderer = getComponentRenderer(componentName);
                  const rendered = renderer(selectedEntity, componentName, handleEntitySelect, getEntityByApplicationId);
                  return rendered ? <div key={componentName}>{rendered}</div> : null;
                })
              )
            ) : (
              <div className={styles.emptyState}>
                <div className={styles.emptyCard}>
                  <Box className={styles.emptyCardIcon} />
                  <div className={styles.emptyTitle}>No selection</div>
                  <div className={styles.emptySub}>Search for an entity or click one in the viewport</div>
                </div>
              </div>
            )}
          </div>
        )}
        {innerTab === 'design' && (
          <div className={styles.tabScroll}>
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
