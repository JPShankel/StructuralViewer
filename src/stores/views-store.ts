import { create } from 'zustand';

/**
 * Camera transform for save/restore (position and orbit target).
 */
export interface CameraTransform {
  position: [number, number, number];
  target: [number, number, number];
}

const DEFAULT_CAMERA: CameraTransform = {
  position: [0, 0, 5],
  target: [0, 0, 0],
};

export interface ViewItem {
  id: string;
  name: string;
  cameraTransform: CameraTransform;
}

export interface ViewsState {
  views: ViewItem[];
  nextId: number;
  addView: (view: Omit<ViewItem, 'id'> & { cameraTransform?: CameraTransform }) => string;
  removeView: (id: string) => void;
  updateView: (id: string, patch: Partial<Pick<ViewItem, 'name' | 'cameraTransform'>>) => void;
  getViews: () => ViewItem[];
}

function generateViewName(views: ViewItem[]): string {
  const used = new Set(views.map((v) => v.name));
  let n = 1;
  while (used.has(`View ${n}`)) n++;
  return `View ${n}`;
}

export const useViewsStore = create<ViewsState>((set, get) => ({
  views: [],
  nextId: 1,

  addView: (view) => {
    const { views, nextId } = get();
    const name = view.name || generateViewName(views);
    const id = `view-${nextId}`;
    set({
      views: [...views, { ...view, id, name, cameraTransform: view.cameraTransform ?? DEFAULT_CAMERA }],
      nextId: nextId + 1,
    });
    return id;
  },

  removeView: (id) => {
    set({ views: get().views.filter((v) => v.id !== id) });
  },

  updateView: (id, patch) => {
    set({
      views: get().views.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    });
  },

  getViews: () => get().views,
}));
