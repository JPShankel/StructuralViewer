/**
 * HedralViewer - Root component
 */
import React from 'react';
import { StandaloneShell } from './standalone-shell';
import { EmbeddedShell } from './embedded-shell';
import { EcsProvider } from '@/contexts/ECSContext';

export interface HedralViewerProps {
  mode: 'standalone' | 'embedded';
}

export const HedralViewer: React.FC<HedralViewerProps> = ({ mode }) => {
  return (
    <EcsProvider>
      {mode === 'embedded' ? <EmbeddedShell /> : <StandaloneShell />}
    </EcsProvider>
  );
};

export default HedralViewer;
