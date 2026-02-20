import type { ClippingBoxMode, GizmoToolMode } from '@/stores/clipping-box-store';
import type { Command, CommandContext } from './types';

export type ClippingTransformSnapshot = {
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number, number];
};

// Toggle clipping enablement for one viewport.
export class SetClippingEnabledCommand implements Command {
  readonly type = 'clipping/set-enabled';

  constructor(
    private readonly viewportId: string,
    private readonly before: boolean,
    private readonly after: boolean,
    private readonly setEnabled: (viewportId: string, enabled: boolean) => void
  ) {}

  execute(_: CommandContext): void {
    this.setEnabled(this.viewportId, this.after);
  }

  undo(_: CommandContext): void {
    this.setEnabled(this.viewportId, this.before);
  }
}

// Switch clipping mode (inside/outside) for one viewport.
export class SetClippingModeCommand implements Command {
  readonly type = 'clipping/set-mode';

  constructor(
    private readonly viewportId: string,
    private readonly before: ClippingBoxMode,
    private readonly after: ClippingBoxMode,
    private readonly setMode: (viewportId: string, mode: ClippingBoxMode) => void
  ) {}

  execute(_: CommandContext): void {
    this.setMode(this.viewportId, this.after);
  }

  undo(_: CommandContext): void {
    this.setMode(this.viewportId, this.before);
  }
}

// Switch global gizmo tool mode (translate/rotate/scale).
export class SetGizmoToolModeCommand implements Command {
  readonly type = 'clipping/set-gizmo-tool-mode';

  constructor(
    private readonly before: GizmoToolMode,
    private readonly after: GizmoToolMode,
    private readonly setGizmoToolMode: (mode: GizmoToolMode) => void
  ) {}

  execute(_: CommandContext): void {
    this.setGizmoToolMode(this.after);
  }

  undo(_: CommandContext): void {
    this.setGizmoToolMode(this.before);
  }
}

// Persist a box transform snapshot (after drag commit / auto-fit).
// Live per-frame drag preview remains in clipping-live-transform.
export class SetClippingTransformCommand implements Command {
  readonly type = 'clipping/set-transform';

  constructor(
    private readonly viewportId: string,
    private readonly before: ClippingTransformSnapshot,
    private readonly after: ClippingTransformSnapshot,
    private readonly setTransform: (
      viewportId: string,
      next: Partial<Pick<ClippingTransformSnapshot, 'position' | 'rotation' | 'size'>>
    ) => void
  ) {}

  execute(_: CommandContext): void {
    this.setTransform(this.viewportId, this.after);
  }

  undo(_: CommandContext): void {
    this.setTransform(this.viewportId, this.before);
  }
}

