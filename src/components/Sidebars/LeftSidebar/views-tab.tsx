import React from 'react';
import { Plus } from 'lucide-react';
import { useActivePanelOptional } from '@/contexts/ActivePanelContext';
import { useViewOptionsStore } from '@/stores/view-options-store';
import { useViewsStore } from '@/stores/views-store';
import { useViewportCameraRegistry } from '@/stores/viewport-camera-registry';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

const border = `1px solid ${sidebarTheme.borderSubtle}`;

function ViewItem({
  view,
  active,
  onSelect,
}: {
  view: { id: string; name: string };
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

  return (
    <button type="button" style={rowStyle} onClick={onSelect} title={view.name}>
      <div style={nameStyle}>{view.name}</div>
    </button>
  );
}

/**
 * Built-in Views tab for the left sidebar.
 * Lists views from the views store. + captures the active panel's camera; selecting a view applies its camera to the active panel.
 */
export function ViewsTab() {
  const views = useViewsStore((s) => s.views);
  const addView = useViewsStore((s) => s.addView);
  const activeViewId = useViewOptionsStore((s) => s.activeViewId);
  const setActiveViewId = useViewOptionsStore((s) => s.setActiveViewId);
  const activePanel = useActivePanelOptional();
  const activePanelId = activePanel?.activePanelId ?? null;
  const getCameraApi = useViewportCameraRegistry((s) => s.get);

  const canAdd = !!activePanelId && !!getCameraApi(activePanelId);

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
    cursor: canAdd ? 'pointer' : 'not-allowed',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    opacity: canAdd ? 1 : 0.5,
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
    const view = views.find((v) => v.id === viewId);
    if (!view || !activePanelId) return;
    const api = getCameraApi(activePanelId);
    if (api) {
      api.setCameraTransform(view.cameraTransform);
    }
    setActiveViewId(viewId);
  };

  const handleAdd = () => {
    if (!activePanelId) return;
    const api = getCameraApi(activePanelId);
    if (!api) return;
    const cameraTransform = api.getCameraTransform();
    const newViewId = addView({ name: '', cameraTransform });
    setActiveViewId(newViewId);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={sectionTitleStyle}>Views</div>
      <div style={headerRowStyle}>
        <span style={{ fontSize: 12, color: sidebarTheme.mutedForeground }} />
        <button type="button" style={addButtonStyle} onClick={handleAdd} disabled={!canAdd} aria-label="Add new view" title={canAdd ? 'Add new view (captures active viewport camera)' : 'Select a viewport first'}>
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
