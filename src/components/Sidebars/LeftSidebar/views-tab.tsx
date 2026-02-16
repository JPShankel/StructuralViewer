import React, { useCallback, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useViewsStore } from '@/stores/views-store';
import {
  leftSidebarSectionTitle,
  leftSidebarIconButton,
  leftSidebarIconButtonLarge,
  leftSidebarListRow,
  leftSidebarListRowLabel,
  leftSidebarHeaderRow,
  leftSidebarEmptyState,
  leftSidebarListContainer,
  leftSidebarDialogOverlay,
  leftSidebarDialog,
  leftSidebarDialogTitle,
  leftSidebarDialogButtonRow,
  leftSidebarInput,
  leftSidebarButtonPrimary,
  leftSidebarButtonSecondary,
  leftSidebarButtonDestructive,
  leftSidebarHelp,
} from '../Shared/left-sidebar-styles';
import styles from './left-sidebar.module.css';

function ViewItem({
  view,
  onEdit,
  onDelete,
}: {
  view: { id: string; name: string };
  onEdit: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  return (
    <div style={leftSidebarListRow} title={view.name}>
      <div style={leftSidebarListRowLabel}>{view.name}</div>
      <button type="button" style={leftSidebarIconButton} onClick={onEdit} aria-label="Edit view" title="Edit view name">
        <Pencil size={12} />
      </button>
      <button type="button" style={leftSidebarIconButton} onClick={onDelete} aria-label="Delete view" title="Delete view">
        <Trash2 size={12} />
      </button>
    </div>
  );
}

/**
 * Built-in Views tab for the left sidebar.
 * Lists views from the views store. Supports adding, removing, editing and updating the views list only; no camera tracking or application.
 */
export function ViewsTab() {
  const views = useViewsStore((s) => s.views);
  const addView = useViewsStore((s) => s.addView);
  const removeView = useViewsStore((s) => s.removeView);
  const updateView = useViewsStore((s) => s.updateView);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [editViewId, setEditViewId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteViewId, setDeleteViewId] = useState<string | null>(null);
  const [deleteViewName, setDeleteViewName] = useState('');

  const handleAddClick = useCallback(() => {
    setCreateName('');
    setCreateDialogOpen(true);
  }, []);

  const handleCreateConfirm = useCallback(() => {
    const name = createName.trim() || `View ${views.length + 1}`;
    addView({ name });
    setCreateDialogOpen(false);
  }, [createName, addView, views.length]);

  const handleEditClick = useCallback((e: React.MouseEvent, viewId: string) => {
    e.stopPropagation();
    const view = views.find((v) => v.id === viewId);
    if (view) {
      setEditViewId(viewId);
      setEditName(view.name);
    }
  }, [views]);

  const handleEditConfirm = useCallback(() => {
    if (!editViewId) return;
    const name = editName.trim();
    if (name) {
      updateView(editViewId, { name });
    }
    setEditViewId(null);
  }, [editViewId, editName, updateView]);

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
    setDeleteViewId(null);
  }, [deleteViewId, removeView]);

  return (
    <div className={styles.viewsRoot}>
      <div style={leftSidebarSectionTitle}>Views</div>
      <div style={leftSidebarHeaderRow}>
        <div className={styles.viewsHeaderSpacer} />
        <button type="button" style={leftSidebarIconButtonLarge} onClick={handleAddClick} aria-label="Add new view" title="Add new view">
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
              onEdit={(e) => handleEditClick(e, view.id)}
              onDelete={(e) => handleDeleteClick(e, view.id)}
            />
          ))
        )}
      </div>

      {createDialogOpen && (
        <div style={leftSidebarDialogOverlay} onClick={() => setCreateDialogOpen(false)}>
          <div style={leftSidebarDialog} onClick={(e) => e.stopPropagation()}>
            <div style={leftSidebarDialogTitle}>New view name</div>
            <input
              type="text"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateConfirm();
                if (e.key === 'Escape') setCreateDialogOpen(false);
              }}
              placeholder={`View ${views.length + 1}`}
              className={styles.viewsDialogInput}
              style={leftSidebarInput}
              autoFocus
            />
            <div style={leftSidebarDialogButtonRow}>
              <button type="button" className={styles.viewsDialogButtonSecondary} style={leftSidebarButtonSecondary} onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </button>
              <button type="button" className={styles.viewsDialogButtonPrimary} style={leftSidebarButtonPrimary} onClick={handleCreateConfirm}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {editViewId !== null && (
        <div style={leftSidebarDialogOverlay} onClick={() => setEditViewId(null)}>
          <div style={leftSidebarDialog} onClick={(e) => e.stopPropagation()}>
            <div style={leftSidebarDialogTitle}>Edit view name</div>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleEditConfirm();
                if (e.key === 'Escape') setEditViewId(null);
              }}
              className={styles.viewsDialogInput}
              style={leftSidebarInput}
              autoFocus
            />
            <div style={leftSidebarDialogButtonRow}>
              <button type="button" className={styles.viewsDialogButtonSecondary} style={leftSidebarButtonSecondary} onClick={() => setEditViewId(null)}>
                Cancel
              </button>
              <button type="button" className={styles.viewsDialogButtonPrimary} style={leftSidebarButtonPrimary} onClick={handleEditConfirm}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteViewId !== null && (
        <div style={leftSidebarDialogOverlay} onClick={() => setDeleteViewId(null)}>
          <div style={leftSidebarDialog} onClick={(e) => e.stopPropagation()}>
            <div style={leftSidebarDialogTitle}>Delete view?</div>
            <p className={styles.viewsDialogHelp} style={leftSidebarHelp}>
              Delete &quot;{deleteViewName}&quot;? This cannot be undone.
            </p>
            <div style={leftSidebarDialogButtonRow}>
              <button type="button" className={styles.viewsDialogButtonSecondary} style={leftSidebarButtonSecondary} onClick={() => setDeleteViewId(null)}>
                Cancel
              </button>
              <button type="button" className={styles.viewsDialogButtonDestructive} style={leftSidebarButtonDestructive} onClick={handleDeleteConfirm}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
