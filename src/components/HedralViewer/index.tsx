/**
 * HedralViewer - Root component
 */
import React from 'react';
import { StandaloneShell } from './standalone-shell';
import { EmbeddedShell } from './embedded-shell';
import { EcsProvider } from '@/contexts/ECSContext';
import { SelectionProvider } from '@/contexts/SelectionContext';

export interface HedralViewerProps {
  mode: 'standalone' | 'embedded';
}

export const HedralViewer: React.FC<HedralViewerProps> = ({ mode }) => {
  return (
    <EcsProvider>
      <SelectionProvider>
        {mode === 'embedded' ? <EmbeddedShell /> : <StandaloneShell />}
      </SelectionProvider>
    </EcsProvider>
  );
};

export default HedralViewer;
