import React, { useCallback, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import { useCameraSnapshotStore } from '@/stores/camera-snapshot-store';
import { useLayersVisibilityStore } from '@/stores/layers-visibility-store';
import type { ViewItem as ViewItemType } from '@/stores/views-store';
import { useViewsStore } from '@/stores/views-store';
import {
  leftSidebarSectionTitle,
  leftSidebarIconButton,
  leftSidebarListRow,
  leftSidebarListRowLabel,
  leftSidebarHeaderRow,
  leftSidebarEmptyState,
  leftSidebarListContainer,
} from '../Shared/sidebar-styles';
import styles from '../Shared/sidebar.module.css';

function ViewItem({
  view,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
}: {
  view: ViewItemType;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  const { background: _bg, ...rowStyle } = leftSidebarListRow;
  return (
    <div
      style={{ ...rowStyle, cursor: 'pointer' }}
      className={`${styles.viewsListRow}${isSelected ? ` ${styles.viewsListRowSelected}` : ''}`}
      title={view.name}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-label={`Apply view ${view.name}`}
      aria-selected={isSelected}
    >
      <div style={leftSidebarListRowLabel}>{view.name}</div>
      <button type="button" style={leftSidebarIconButton} onClick={(e) => { e.stopPropagation(); onEdit(e); }} aria-label="Edit view" title="Edit view name">
        <Pencil size={12} />
      </button>
      <button type="button" style={leftSidebarIconButton} onClick={(e) => { e.stopPropagation(); onDelete(e); }} aria-label="Delete view" title="Delete view">
        <Trash2 size={12} />
      </button>
    </div>
  );
}

/**
 * Built-in Views tab for the left sidebar.
 * Lists views from the views store. When creating a new view, preserves camera,
 * physical/analytical options, and entity visibility from the active viewport.
 */
export function ViewsTab() {
  const views = useViewsStore((s) => s.views);
  const addView = useViewsStore((s) => s.addView);
  const removeView = useViewsStore((s) => s.removeView);
  const updateView = useViewsStore((s) => s.updateView);

  const activeViewportTabId = useViewOptionsStore((s) => s.activeViewportTabId);
  const refreshCameraSnapshot = useCameraSnapshotStore((s) => s.refreshCameraSnapshot);
  const getCameraSnapshot = useCameraSnapshotStore((s) => s.getCameraSnapshot);
  const setPendingCameraApply = useCameraSnapshotStore((s) => s.setPendingCameraApply);
  const requestInvalidate = useCameraSnapshotStore((s) => s.requestInvalidate);
  const optionsByViewportId = useViewOptionsStore((s) => s.optionsByViewportId);
  const setPhysicalForViewport = useViewOptionsStore((s) => s.setPhysicalForViewport);
  const setAnalyticalForViewport = useViewOptionsStore((s) => s.setAnalyticalForViewport);
  const entityVisibilityByViewport = useLayersVisibilityStore((s) => s.entityVisibilityByViewport);
  const setViewportEntityVisibility = useLayersVisibilityStore((s) => s.setViewportEntityVisibility);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [editViewId, setEditViewId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteViewId, setDeleteViewId] = useState<string | null>(null);
  const [deleteViewName, setDeleteViewName] = useState('');
  const [selectedViewId, setSelectedViewId] = useState<string | null>(null);

  const handleAddClick = useCallback(() => {
    setCreateName('');
    setCreateDialogOpen(true);
  }, []);

  const buildSnapshotFromActiveViewport = useCallback(() => {
    if (!activeViewportTabId) {
      return undefined;
    }
    refreshCameraSnapshot(activeViewportTabId);
    const camera = getCameraSnapshot(activeViewportTabId);
    const viewportOptions = optionsByViewportId[activeViewportTabId] ?? { physical: true, analytical: false };
    const entityVisibility = entityVisibilityByViewport[activeViewportTabId];
    return {
      ...(camera && { camera }),
      viewportOptions,
      ...(entityVisibility && Object.keys(entityVisibility).length > 0 && { entityVisibility: { ...entityVisibility } }),
    };
  }, [activeViewportTabId, refreshCameraSnapshot, getCameraSnapshot, optionsByViewportId, entityVisibilityByViewport]);

  const handleCreateConfirm = useCallback(() => {
    if (!activeViewportTabId) return;
    const name = createName.trim() || `View ${views.length + 1}`;
    const snapshot = buildSnapshotFromActiveViewport();
    addView({ name, ...(snapshot && { snapshot }) });
    setCreateDialogOpen(false);
  }, [activeViewportTabId, createName, addView, views.length, buildSnapshotFromActiveViewport]);

  const handleEditClick = useCallback((e: React.MouseEvent, viewId: string) => {
    e.stopPropagation();
    const view = views.find((v) => v.id === viewId);
    if (view) {
      setEditViewId(viewId);
      setEditName(view.name);
    }
  }, [views]);

  const handleEditConfirm = useCallback(() => {
    if (!activeViewportTabId) return;
    if (!editViewId) return;
    const name = editName.trim();
    const snapshot = buildSnapshotFromActiveViewport();
    updateView(editViewId, { ...(name && { name }), ...(snapshot && { snapshot }) });
    setEditViewId(null);
  }, [activeViewportTabId, editViewId, editName, updateView, buildSnapshotFromActiveViewport]);

  const handleDeleteClick = useCallback((e: React.MouseEvent, viewId: string) => {
    e.stopPropagation();
    const view = views.find((v) => v.id === viewId);
    if (view) {
      setDeleteViewId(viewId);
      setDeleteViewName(view.name);
    }
  }, [views]);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteViewId) return;
    removeView(deleteViewId);
    if (selectedViewId === deleteViewId) setSelectedViewId(null);
    setDeleteViewId(null);
  }, [deleteViewId, removeView, selectedViewId]);

  const handleViewSelect = useCallback(
    (view: ViewItemType) => {
      if (!activeViewportTabId) return;
      const snapshot = view.snapshot;
      if (!snapshot) return;

      setSelectedViewId(view.id);
      if (snapshot.camera) {
        setPendingCameraApply(activeViewportTabId, snapshot.camera);
      }
      if (snapshot.viewportOptions) {
        setPhysicalForViewport(activeViewportTabId, snapshot.viewportOptions.physical);
        setAnalyticalForViewport(activeViewportTabId, snapshot.viewportOptions.analytical);
      }
      if (snapshot.entityVisibility && Object.keys(snapshot.entityVisibility).length > 0) {
        setViewportEntityVisibility(activeViewportTabId, snapshot.entityVisibility);
      }
      console.log('requestInvalidate', );
      requestInvalidate();
    },
    [
      activeViewportTabId,
      setPendingCameraApply,
      setPhysicalForViewport,
      setAnalyticalForViewport,
      setViewportEntityVisibility,
      requestInvalidate,
    ]
  );

  return (
    <div className={styles.viewsRoot}>
      <div style={leftSidebarSectionTitle}>Views</div>
      <div style={leftSidebarHeaderRow}>
        <div className={styles.headerSpacer} />
        <button type="button" className={styles.addButton} onClick={handleAddClick} aria-label="Add new view" title="Add new view">
          <Plus size={16} />
        </button>
      </div>
      <div style={leftSidebarListContainer}>
        {views.length === 0 ? (
          <div style={leftSidebarEmptyState}>
            No views saved yet. Click the + button to create your first view.
          </div>
        ) : (
          views.map((view) => (
            <ViewItem
              key={view.id}
              view={view}
              isSelected={view.id === selectedViewId}
              onSelect={() => handleViewSelect(view)}
              onEdit={(e) => handleEditClick(e, view.id)}
              onDelete={(e) => handleDeleteClick(e, view.id)}
            />
          ))
        )}
      </div>

      {createDialogOpen && (
        <div className={styles.dialogOverlay} onClick={() => setCreateDialogOpen(false)}>
          <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
            <div className={styles.dialogTitle}>New view name</div>
            <input
              type="text"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateConfirm();
                if (e.key === 'Escape') setCreateDialogOpen(false);
              }}
              placeholder={`View ${views.length + 1}`}
              className={styles.dialogInput}
              autoFocus
            />
            <div className={styles.dialogButtonRow}>
              <button type="button" className={styles.dialogButtonSecondary} onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </button>
              <button type="button" className={styles.dialogButtonPrimary} onClick={handleCreateConfirm}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {editViewId !== null && (
        <div className={styles.dialogOverlay} onClick={() => setEditViewId(null)}>
          <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
            <div className={styles.dialogTitle}>Edit view name</div>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleEditConfirm();
                if (e.key === 'Escape') setEditViewId(null);
              }}
              className={styles.dialogInput}
              autoFocus
            />
            <div className={styles.dialogButtonRow}>
              <button type="button" className={styles.dialogButtonSecondary} onClick={() => setEditViewId(null)}>
                Cancel
              </button>
              <button type="button" className={styles.dialogButtonPrimary} onClick={handleEditConfirm}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteViewId !== null && (
        <div className={styles.dialogOverlay} onClick={() => setDeleteViewId(null)}>
          <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
            <div className={styles.dialogTitle}>Delete view?</div>
            <p className={styles.dialogHelp}>
              Delete &quot;{deleteViewName}&quot;? This cannot be undone.
            </p>
            <div className={styles.dialogButtonRow}>
              <button type="button" className={styles.dialogButtonSecondary} onClick={() => setDeleteViewId(null)}>
                Cancel
              </button>
              <button type="button" className={styles.dialogButtonDestructive} onClick={handleDeleteConfirm}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
