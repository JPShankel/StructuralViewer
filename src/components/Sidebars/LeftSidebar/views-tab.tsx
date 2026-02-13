import React, { useCallback, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useViewOptionsStore } from '@/stores/view-options-store';
import { useViewsStore } from '@/stores/views-store';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

const border = `1px solid ${sidebarTheme.borderSubtle}`;

const iconBtnStyle: React.CSSProperties = {
  width: 22,
  height: 22,
  borderRadius: 4,
  border,
  background: 'transparent',
  color: sidebarTheme.mutedForeground,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
};

function ViewItem({
  view,
  active,
  onSelect,
  onEdit,
  onDelete,
}: {
  view: { id: string; name: string };
  active: boolean;
  onSelect: () => void;
  onEdit: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  const rowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '6px 8px',
    borderRadius: 6,
    border,
    background: active ? sidebarTheme.accentSoft : 'transparent',
    cursor: 'pointer',
    marginBottom: 4,
  };
  const nameStyle: React.CSSProperties = {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    color: sidebarTheme.foreground,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  };

  return (
    <div style={rowStyle} onClick={onSelect} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); } }} title={view.name}>
      <div style={nameStyle}>{view.name}</div>
      <button type="button" style={iconBtnStyle} onClick={onEdit} aria-label="Edit view" title="Edit view name">
        <Pencil size={12} />
      </button>
      <button type="button" style={iconBtnStyle} onClick={onDelete} aria-label="Delete view" title="Delete view">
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
  const activeViewId = useViewOptionsStore((s) => s.activeViewId);
  const setActiveViewId = useViewOptionsStore((s) => s.setActiveViewId);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [editViewId, setEditViewId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteViewId, setDeleteViewId] = useState<string | null>(null);
  const [deleteViewName, setDeleteViewName] = useState('');

  const sectionTitleStyle: React.CSSProperties = {
    fontSize: 11,
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: sidebarTheme.mutedForeground,
    marginBottom: 8,
  };
  const headerRowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  };
  const addButtonStyle: React.CSSProperties = {
    width: 28,
    height: 28,
    borderRadius: 6,
    border,
    background: sidebarTheme.accentSoft,
    color: sidebarTheme.foreground,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  };
  const emptyStyle: React.CSSProperties = {
    fontSize: 12,
    color: sidebarTheme.mutedForeground,
    textAlign: 'center',
    padding: '24px 12px',
  };
  const listStyle: React.CSSProperties = {
    flex: 1,
    minHeight: 0,
    overflow: 'auto',
  };

  const handleViewSelect = (viewId: string) => {
    setActiveViewId(viewId);
  };

  const handleAddClick = useCallback(() => {
    setCreateName('');
    setCreateDialogOpen(true);
  }, []);

  const handleCreateConfirm = useCallback(() => {
    const name = createName.trim() || `View ${views.length + 1}`;
    const newViewId = addView({ name });
    setActiveViewId(newViewId);
    setCreateDialogOpen(false);
  }, [createName, addView, views.length, setActiveViewId]);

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
    if (activeViewId === deleteViewId) {
      setActiveViewId(null);
    }
    setDeleteViewId(null);
  }, [deleteViewId, activeViewId, removeView, setActiveViewId]);

  const overlayStyle: React.CSSProperties = {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  };
  const dialogStyle: React.CSSProperties = {
    background: sidebarTheme.appBackground,
    border,
    borderRadius: 10,
    padding: 16,
    minWidth: 260,
    boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
  };
  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px 10px',
    marginTop: 8,
    marginBottom: 12,
    border,
    borderRadius: 6,
    background: sidebarTheme.background,
    color: sidebarTheme.foreground,
    fontSize: 12,
    boxSizing: 'border-box',
  };
  const dialogTitleStyle: React.CSSProperties = {
    fontSize: 12,
    fontWeight: 600,
    color: sidebarTheme.foreground,
  };
  const buttonRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 8,
  };
  const primaryBtnStyle: React.CSSProperties = {
    padding: '6px 14px',
    borderRadius: 6,
    border,
    background: sidebarTheme.primary,
    color: sidebarTheme.background,
    fontSize: 12,
    fontWeight: 500,
    cursor: 'pointer',
  };
  const secondaryBtnStyle: React.CSSProperties = {
    padding: '6px 14px',
    borderRadius: 6,
    border,
    background: sidebarTheme.accentSoft,
    color: sidebarTheme.foreground,
    fontSize: 12,
    cursor: 'pointer',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={sectionTitleStyle}>Views</div>
      <div style={headerRowStyle}>
        <span style={{ fontSize: 12, color: sidebarTheme.mutedForeground }} />
        <button type="button" style={addButtonStyle} onClick={handleAddClick} aria-label="Add new view" title="Add new view">
          <Plus size={16} />
        </button>
      </div>
      <div style={listStyle}>
        {views.length === 0 ? (
          <div style={emptyStyle}>
            No views saved yet. Click the + button to create your first view.
          </div>
        ) : (
          views.map((view) => (
            <ViewItem
              key={view.id}
              view={view}
              active={activeViewId === view.id}
              onSelect={() => handleViewSelect(view.id)}
              onEdit={(e) => handleEditClick(e, view.id)}
              onDelete={(e) => handleDeleteClick(e, view.id)}
            />
          ))
        )}
      </div>

      {createDialogOpen && (
        <div style={overlayStyle} onClick={() => setCreateDialogOpen(false)}>
          <div style={dialogStyle} onClick={(e) => e.stopPropagation()}>
            <div style={dialogTitleStyle}>New view name</div>
            <input
              type="text"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateConfirm();
                if (e.key === 'Escape') setCreateDialogOpen(false);
              }}
              placeholder={`View ${views.length + 1}`}
              style={inputStyle}
              autoFocus
            />
            <div style={buttonRowStyle}>
              <button type="button" style={secondaryBtnStyle} onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </button>
              <button type="button" style={primaryBtnStyle} onClick={handleCreateConfirm}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {editViewId !== null && (
        <div style={overlayStyle} onClick={() => setEditViewId(null)}>
          <div style={dialogStyle} onClick={(e) => e.stopPropagation()}>
            <div style={dialogTitleStyle}>Edit view name</div>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleEditConfirm();
                if (e.key === 'Escape') setEditViewId(null);
              }}
              style={inputStyle}
              autoFocus
            />
            <div style={buttonRowStyle}>
              <button type="button" style={secondaryBtnStyle} onClick={() => setEditViewId(null)}>
                Cancel
              </button>
              <button type="button" style={primaryBtnStyle} onClick={handleEditConfirm}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteViewId !== null && (
        <div style={overlayStyle} onClick={() => setDeleteViewId(null)}>
          <div style={dialogStyle} onClick={(e) => e.stopPropagation()}>
            <div style={dialogTitleStyle}>Delete view?</div>
            <p style={{ fontSize: 12, color: sidebarTheme.mutedForeground, margin: '8px 0 12px' }}>
              Delete &quot;{deleteViewName}&quot;? This cannot be undone.
            </p>
            <div style={buttonRowStyle}>
              <button type="button" style={secondaryBtnStyle} onClick={() => setDeleteViewId(null)}>
                Cancel
              </button>
              <button type="button" style={{ ...primaryBtnStyle, background: sidebarTheme.destructive, color: '#fff' }} onClick={handleDeleteConfirm}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
