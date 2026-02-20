import type { Command, CommandContext } from './types';

export class CommandBus {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];

  constructor(private readonly ctx: CommandContext) {}

  // Dispatch executes the command and appends it to undo history.
  // If the previous command supports merging, we replace the stack top
  // with the merged command and execute the merged snapshot.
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

  // Undo pops from undo history, runs inverse mutation, then pushes to redo history.
  undo() {
    const cmd = this.undoStack.pop();
    if (!cmd) return;
    cmd.undo(this.ctx);
    this.redoStack.push(cmd);
  }

  // Redo re-executes the most recently undone command and restores it to undo history.
  redo() {
    const cmd = this.redoStack.pop();
    if (!cmd) return;
    cmd.execute(this.ctx);
    this.undoStack.push(cmd);
  }
}

