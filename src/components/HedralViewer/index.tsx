/**
 * HedralViewer - Root component
 */
import React, { useEffect } from 'react';
import * as THREE from 'three';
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
  /** When true (e.g. host provides EcsProvider + SelectionProvider), do not render providers; use host's. */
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
  useEffect(() => {
    // Ensure Z-up convention for embedded and standalone usage.
    THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
  }, []);

  const content = (
    <>
      <BridgeConnector bridge={bridge} />
      {mode === 'embedded' ? <EmbeddedShell /> : <StandaloneShell />}
    </>
  );

  if (skipProviders) {
    return content;
  }

  return (
    <EcsProvider dbUrl={dbUrl} autoHydrate={resolvedAutoHydrate}>
      <SelectionProvider>{content}</SelectionProvider>
    </EcsProvider>
  );
};

export default HedralViewer;
