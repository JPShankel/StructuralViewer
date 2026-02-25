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
  /** When set, the viewport should apply this camera state on next frame (then clear). */
  pendingApplyByViewportId: Record<string, CameraSnapshot>;

  setCameraSnapshot: (viewportId: string, snapshot: CameraSnapshot) => void;
  getCameraSnapshot: (viewportId: string) => CameraSnapshot | undefined;
  setPendingCameraApply: (viewportId: string, snapshot: CameraSnapshot | null) => void;
  getPendingCameraApply: (viewportId: string) => CameraSnapshot | undefined;
}

export const useCameraSnapshotStore = create<CameraSnapshotState>((set, get) => ({
  byViewportId: {},
  pendingApplyByViewportId: {},

  setCameraSnapshot: (viewportId, snapshot) =>
    set((s) => ({
      byViewportId: {
        ...s.byViewportId,
        [viewportId]: snapshot,
      },
    })),

  getCameraSnapshot: (viewportId) => get().byViewportId[viewportId],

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
}));
