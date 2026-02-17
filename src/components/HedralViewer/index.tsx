/**
 * HedralViewer - Root component
 */
import React from 'react';
import { StandaloneShell } from './standalone-shell';
import { EmbeddedShell } from './embedded-shell';
import { BridgeConnector } from './bridge-connector';
import { EcsProvider } from '@/contexts/ECSContext';
import { ViewOptionsProvider } from '@/contexts/ViewOptionsContext';
import type { HedralViewerBridge } from '@/bridge/host-bridge';
import { configureThreeGlobals } from '@/runtime/three/configure-three-globals';

// One-time global Three.js setup for this runtime.
configureThreeGlobals();

export interface HedralViewerProps {
  mode: 'standalone' | 'embedded';
  bridge?: HedralViewerBridge;
  dbUrl?: string;
  autoHydrate?: boolean;
  /** When true, do not wrap in EcsProvider; use the host's provider composition. */
  skipProviders?: boolean;
}

export const HedralViewer: React.FC<HedralViewerProps> = ({
  mode,
  bridge,
  dbUrl,
  autoHydrate,
  skipProviders = false,
}) => {
  const resolvedAutoHydrate = autoHydrate ?? mode === 'standalone';
  const content = (
    <>
      <BridgeConnector bridge={bridge} />
      {mode === 'embedded' ? <EmbeddedShell /> : <StandaloneShell />}
    </>
  );

  if (skipProviders) {
    return <ViewOptionsProvider>{content}</ViewOptionsProvider>;
  }

  return (
    <ViewOptionsProvider>
      <EcsProvider dbUrl={dbUrl} autoHydrate={resolvedAutoHydrate}>
        {content}
      </EcsProvider>
    </ViewOptionsProvider>
  );
};

export default HedralViewer;
