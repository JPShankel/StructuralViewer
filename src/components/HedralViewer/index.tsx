/**
 * HedralViewer - Root component
 */
import React from 'react';
import { StandaloneShell } from './standalone-shell';
import { EmbeddedShell } from './embedded-shell';
import { BridgeConnector } from './bridge-connector';
import { EcsProvider } from '@/contexts/ECSContext';
import { SelectionProvider } from '@/contexts/SelectionContext';
import type { HedralViewerBridge } from '@/bridge/host-bridge';

export interface HedralViewerProps {
  mode: 'standalone' | 'embedded';
  bridge?: HedralViewerBridge;
  dbUrl?: string;
  autoHydrate?: boolean;
}

export const HedralViewer: React.FC<HedralViewerProps> = ({ mode, bridge, dbUrl, autoHydrate }) => {
  const resolvedAutoHydrate = autoHydrate ?? mode === 'standalone';

  return (
    <EcsProvider dbUrl={dbUrl} autoHydrate={resolvedAutoHydrate}>
      <SelectionProvider>
        <BridgeConnector bridge={bridge} />
        {mode === 'embedded' ? <EmbeddedShell /> : <StandaloneShell />}
      </SelectionProvider>
    </EcsProvider>
  );
};

export default HedralViewer;
