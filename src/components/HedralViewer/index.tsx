/**
 * HedralViewer - Root component
 */
import React from 'react';

export interface HedralViewerProps {
  mode: 'standalone' | 'embedded';
}

export const HedralViewer: React.FC<HedralViewerProps> = ({ mode }) => {
  return (
    <div className="hedral-viewer">
      <h1>Hedral Viewer v2 - {mode}</h1>
    </div>
  );
};

export default HedralViewer;
