import type { ClippingBoxMode } from '@/stores/clipping-box-store';

type CommandContext = {
  now: () => number;
};

interface Command {
  readonly type: string;
  execute(ctx: CommandContext): void;
  undo(ctx: CommandContext): void;
  canMergeWith?(next: Command): boolean;
  mergeWith?(next: Command): Command;
}

class CommandBus {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];

  constructor(private readonly ctx: CommandContext) {}

  dispatch(cmd: Command) {
    const previous = this.undoStack[this.undoStack.length - 1];
    if (previous?.canMergeWith?.(cmd) && previous.mergeWith) {
      const merged = previous.mergeWith(cmd);
      this.undoStack[this.undoStack.length - 1] = merged;
      merged.execute(this.ctx);
      this.redoStack = [];
      return;
    }

    cmd.execute(this.ctx);
    this.undoStack.push(cmd);
    this.redoStack = [];
  }

  undo() {
    const cmd = this.undoStack.pop();
    if (!cmd) return;
    cmd.undo(this.ctx);
    this.redoStack.push(cmd);
  }

  redo() {
    const cmd = this.redoStack.pop();
    if (!cmd) return;
    cmd.execute(this.ctx);
    this.undoStack.push(cmd);
  }
}

export type ClippingTransformSnapshot = {
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number, number];
};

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

const clippingCommandBus = new CommandBus({
  now: () => Date.now(),
});

export function dispatchClippingCommand(command: SetClippingEnabledCommand | SetClippingModeCommand | SetClippingTransformCommand) {
  clippingCommandBus.dispatch(command);
}

export function undoClippingCommand() {
  clippingCommandBus.undo();
}

export function redoClippingCommand() {
  clippingCommandBus.redo();
}
