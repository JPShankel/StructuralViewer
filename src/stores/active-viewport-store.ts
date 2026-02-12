import { create } from 'zustand';
import type { PanelId, TabId } from '@/components/PanelSystem/workspace-types';

/**
 * Global store for the currently active viewport (panel + tab).
 * Used so the Views tab can resolve the active viewport even when rendered
 * outside the viewer tree (e.g. host-rendered sidebar in embedded mode).
 * The viewer's ActivePanelProvider keeps this store in sync with its context.
 */
interface ActiveViewportState {
  activePanelId: PanelId | null;
  activeTabId: TabId | null;
  setActivePanelId: (id: PanelId | null) => void;
  setActiveTabId: (id: TabId | null) => void;
}

export const useActiveViewportStore = create<ActiveViewportState>((set) => ({
  activePanelId: null,
  activeTabId: null,
  setActivePanelId: (id) => set({ activePanelId: id }),
  setActiveTabId: (id) => set({ activeTabId: id }),
}));
