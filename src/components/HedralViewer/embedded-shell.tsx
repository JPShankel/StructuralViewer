import React from 'react';
import { ShellLayout } from './shell-layout';

export function EmbeddedShell() {
  // Embedded mode is intended to live inside a host application layout.
  return <ShellLayout rootHeight="100%" showLeftSidebar={false} showRightSidebar={false} />;
}


