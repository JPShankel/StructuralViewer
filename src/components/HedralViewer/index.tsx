/**
 * HedralViewer - Root component
 */
import React from 'react';
import { StandaloneShell } from './standalone-shell';
import { EmbeddedShell } from './embedded-shell';

export interface HedralViewerProps {
  mode: 'standalone' | 'embedded';
}

export const HedralViewer: React.FC<HedralViewerProps> = ({ mode }) => {
  if (mode === 'embedded') return <EmbeddedShell />;
  return <StandaloneShell />;
};

export default HedralViewer;
