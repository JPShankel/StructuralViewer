/**
 * HedralViewer - Root component
 */
import React from 'react';
import { StandaloneShell } from './standalone-shell';
import { EmbeddedShell } from './embedded-shell';
import { BridgeConnector } from './bridge-connector';
import { EcsProvider } from '@/contexts/ECSContext';
import { SelectionProvider } from '@/contexts/SelectionContext';
import { ViewOptionsProvider } from '@/contexts/ViewOptionsContext';
import type { HedralViewerBridge } from '@/bridge/host-bridge';

export interface HedralViewerProps {
  mode: 'standalone' | 'embedded';
  bridge?: HedralViewerBridge;
  dbUrl?: string;
  autoHydrate?: boolean;
  /** When true, do not wrap in EcsProvider/SelectionProvider; use the host's (e.g. ViewerV2LayoutWrapper). Required for geometry when host hydrates the outer store. */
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
        <SelectionProvider>{content}</SelectionProvider>
      </EcsProvider>
    </ViewOptionsProvider>
  );
};

export default HedralViewer;
