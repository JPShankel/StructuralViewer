import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useEcsStore } from '@/contexts/ECSContext';
import { useViewOptionsStore } from '@/stores/view-options-store';
import { getViewsFromEntities, type ViewRow } from './views-utils';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

const border = `1px solid ${sidebarTheme.borderSubtle}`;

function formatUpdatedAt(lastModified: string | undefined): string {
  if (!lastModified) return '';
  try {
    const date = new Date(lastModified);
    if (isNaN(date.getTime())) return '';
    const now = Date.now();
    const sec = Math.floor((now - date.getTime()) / 1000);
    if (sec < 60) return 'just now';
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    if (sec < 604800) return `${Math.floor(sec / 86400)}d ago`;
    return date.toLocaleDateString();
  } catch {
    return '';
  }
}

function ViewItem({
  view,
  active,
  onSelect,
}: {
  view: ViewRow;
  active: boolean;
  onSelect: () => void;
}) {
  const rowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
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
  const metaStyle: React.CSSProperties = {
    fontSize: 11,
    color: sidebarTheme.mutedForeground,
    flexShrink: 0,
  };

  return (
    <button type="button" style={rowStyle} onClick={onSelect} title={view.name}>
      <div style={nameStyle}>{view.name}</div>
      {view.lastModified ? <span style={metaStyle}>{formatUpdatedAt(view.lastModified)}</span> : null}
    </button>
  );
}

/**
 * Built-in Views tab for the left sidebar.
 * Lists views from ECS and applies the selected view (sets active view id; camera apply can be wired via bridge later).
 */
export function ViewsTab() {
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const activeViewId = useViewOptionsStore((s) => s.activeViewId);
  const setActiveViewId = useViewOptionsStore((s) => s.setActiveViewId);

  const views = useMemo(
    () => getViewsFromEntities(entitiesByApplicationId),
    [entitiesByApplicationId]
  );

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
    // TODO: apply viewpoint (camera + options) via bridge or viewer camera API
  };

  const handleAdd = () => {
    // TODO: create view (capture current camera + options); may require host bridge when embedded
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={sectionTitleStyle}>Views</div>
      <div style={headerRowStyle}>
        <span style={{ fontSize: 12, color: sidebarTheme.mutedForeground }} />
        <button type="button" style={addButtonStyle} onClick={handleAdd} aria-label="Add new view" title="Add new view">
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
            />
          ))
        )}
      </div>
    </div>
  );
}
