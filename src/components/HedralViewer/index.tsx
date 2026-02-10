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
  /** When true, do not wrap in EcsProvider/SelectionProvider; use the host's (e.g. ViewerV2LayoutWrapper). Required for geometry when host hydrates the outer store. */
  skipProviders?: boolean;
}

export const HedralViewer: React.FC<HedralViewerProps> = ({ mode, bridge, dbUrl, autoHydrate, skipProviders }) => {
  useEffect(() => {
    // Ensure Z-up convention for embedded and standalone usage.
    THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
  }, []);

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
    <EcsProvider dbUrl={dbUrl} autoHydrate={resolvedAutoHydrate}>
      <SelectionProvider>
        {content}
      </SelectionProvider>
    </EcsProvider>
  );
};

export default HedralViewer;
