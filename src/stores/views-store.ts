import { create } from 'zustand';

export interface ViewItem {
  id: string;
  name: string;
}

export interface ViewsState {
  views: ViewItem[];
  nextId: number;
  addView: (view: Omit<ViewItem, 'id'>) => string;
  removeView: (id: string) => void;
  updateView: (id: string, patch: Partial<Pick<ViewItem, 'name'>>) => void;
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
      views: [...views, { ...view, id, name }],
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
