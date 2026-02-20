import { CommandBus } from './command-bus';

export * from './types';
export * from './commands';

const clippingCommandBus = new CommandBus({
  now: () => Date.now(),
});

export function dispatchClippingCommand(cmd: Parameters<CommandBus['dispatch']>[0]) {
  clippingCommandBus.dispatch(cmd);
}

export function undoClippingCommand() {
  clippingCommandBus.undo();
}

export function redoClippingCommand() {
  clippingCommandBus.redo();
}

