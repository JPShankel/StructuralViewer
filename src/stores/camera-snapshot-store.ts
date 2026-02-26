import { create } from 'zustand';

/**
 * Full camera transform: position (world space) and orientation (quaternion).
 * Used when saving/restoring views so both location and angle are preserved.
 */
export type CameraSnapshot = {
  position: [number, number, number];
  quaternion: [number, number, number, number];
};

export interface CameraSnapshotState {
  /** Per-viewport camera state for view snapshot creation. */
  byViewportId: Record<string, CameraSnapshot>;
  /** Per-viewport camera readers used to capture snapshot on demand. */
  cameraSnapshotReaderByViewportId: Record<string, () => CameraSnapshot>;
  /** When set, the viewport should apply this camera state on next frame (then clear). */
  pendingApplyByViewportId: Record<string, CameraSnapshot>;
  /** Incremented when a view is applied; canvas subscribes and calls invalidate() so frameloop="demand" runs a frame. */
  invalidateRequestToken: number;

  setCameraSnapshot: (viewportId: string, snapshot: CameraSnapshot) => void;
  getCameraSnapshot: (viewportId: string) => CameraSnapshot | undefined;
  setCameraSnapshotReader: (viewportId: string, reader: (() => CameraSnapshot) | null) => void;
  refreshCameraSnapshot: (viewportId: string) => CameraSnapshot | undefined;
  setPendingCameraApply: (viewportId: string, snapshot: CameraSnapshot | null) => void;
  getPendingCameraApply: (viewportId: string) => CameraSnapshot | undefined;
  /** Call after applying a view so the active viewport re-renders (frameloop="demand"). */
  requestInvalidate: () => void;
}

export const useCameraSnapshotStore = create<CameraSnapshotState>((set, get) => ({
  byViewportId: {},
  cameraSnapshotReaderByViewportId: {},
  pendingApplyByViewportId: {},
  invalidateRequestToken: 0,

  setCameraSnapshot: (viewportId, snapshot) =>
    set((s) => {
      console.log('setCameraSnapshot WRITE', viewportId, snapshot);
      return {
        byViewportId: {
          ...s.byViewportId,
          [viewportId]: snapshot,
        },
      };
    }),

  getCameraSnapshot: (viewportId) => get().byViewportId[viewportId],

  setCameraSnapshotReader: (viewportId, reader) =>
    set((s) => {
      if (reader === null) {
        const { [viewportId]: _, ...rest } = s.cameraSnapshotReaderByViewportId;
        return { cameraSnapshotReaderByViewportId: rest };
      }
      return {
        cameraSnapshotReaderByViewportId: {
          ...s.cameraSnapshotReaderByViewportId,
          [viewportId]: reader,
        },
      };
    }),

  refreshCameraSnapshot: (viewportId) => {
    const reader = get().cameraSnapshotReaderByViewportId[viewportId];
    if (!reader) return get().byViewportId[viewportId];

    const snapshot = reader();
    get().setCameraSnapshot(viewportId, snapshot);
    return snapshot;
  },

  setPendingCameraApply: (viewportId, snapshot) =>
    set((s) => {
      if (snapshot === null) {
        const { [viewportId]: _, ...rest } = s.pendingApplyByViewportId;
        return { pendingApplyByViewportId: rest };
      }
      return {
        pendingApplyByViewportId: {
          ...s.pendingApplyByViewportId,
          [viewportId]: snapshot,
        },
      };
    }),

  getPendingCameraApply: (viewportId) => get().pendingApplyByViewportId[viewportId],

  requestInvalidate: () =>
    set((s) => ({ invalidateRequestToken: s.invalidateRequestToken + 1 })),
}));
