import React from 'react';
import ReactDOM from 'react-dom/client';
import * as THREE from 'three';
import { HedralViewer } from './components/HedralViewer';

// Dev shell needs a full-height root to show the 3-column layout.
document.documentElement.style.height = '100%';
document.body.style.height = '100%';
document.body.style.margin = '0';

// Coordinate system convention:
// - Z-up (not Three.js default)
// - Left-handed world space (implemented via data conversion when ingesting ECS geometry)
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HedralViewer mode="standalone" />
  </React.StrictMode>
);


