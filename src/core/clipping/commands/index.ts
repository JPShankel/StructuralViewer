import { CommandBus } from './command-bus';

export * from './types';
export * from './commands';

// App-level clipping command history singleton.
const clippingCommandBus = new CommandBus({
  now: () => Date.now(),
});

// Preferred entry point for clipping mutations that should be undoable.
export function dispatchClippingCommand(cmd: Parameters<CommandBus['dispatch']>[0]) {
  clippingCommandBus.dispatch(cmd);
}

export function undoClippingCommand() {
  clippingCommandBus.undo();
}

export function redoClippingCommand() {
  clippingCommandBus.redo();
}

