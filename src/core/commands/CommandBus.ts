import type { Command, CommandContext } from './types';

export class CommandBus {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];

  constructor(private readonly ctx: CommandContext) {}

  dispatch(cmd: Command) {
    const prev = this.undoStack[this.undoStack.length - 1];
    if (prev?.canMergeWith?.(cmd) && prev.mergeWith) {
      const merged = prev.mergeWith(cmd);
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

