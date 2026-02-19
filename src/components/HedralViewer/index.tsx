/**
 * HedralViewer - Root component
 */
import React from 'react';
import * as THREE from 'three';
import { StandaloneShell } from './standalone-shell';
import { EmbeddedShell } from './embedded-shell';
import { BridgeConnector } from './bridge-connector';
import { EcsProvider } from '@/contexts/ECSContext';
import { ViewOptionsProvider } from '@/contexts/ViewOptionsContext';
import type { HedralViewerBridge } from '@/bridge/host-bridge';

// One-time: Hedral uses Z-up across all scenes.
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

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
    return <>{content}</>;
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
