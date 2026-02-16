import React from 'react';
import { View } from '@react-three/drei';
import Controls from './Setup/Controls/Controls';
import MainCamera from './Setup/Cameras/MainCamera';
import { SharedSceneContent  } from './SharedSceneContent ';

export function ViewportView({ viewportId }: { viewportId: string }) {
  return (
    <View
      // Important: this is an HTML tracking element that defines the scissor rect.
      // It must take up the full viewport panel area.
      style={{ width: '100%', height: '100%', background: 'transparent' }}
      // Keep a stable id for debugging / querying.
      id={`viewport-view-${viewportId}`}
      // Used to distinguish real viewport views from other elements (e.g. #viewport-container).
      data-viewport-view="true"
    >
      {/* Per-view camera + controls */}
      <Controls />
      <MainCamera />

      {/* Shared scene content */}
      <SharedSceneContent viewportId={viewportId} />
    </View>
  );
}

