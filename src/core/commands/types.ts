export type CommandContext = {
  now: () => number;
};

export interface Command {
  readonly type: string;
  execute(ctx: CommandContext): void;
  undo(ctx: CommandContext): void;
  canMergeWith?(next: Command): boolean;
  mergeWith?(next: Command): Command;
}

