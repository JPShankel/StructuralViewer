import React from 'react';
import { CentralPanel } from '@/components/Panels/CentralPanel/central-panel';

export function EmbeddedShell() {
  // Embedded mode is intended to live inside a host application layout.
  return (
    <div style={{ width: '100%', height: '100%' }}>
      <CentralPanel rightSidebarOpen={false} />
    </div>
  );
}


