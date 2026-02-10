import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/main.css'

import { HedralViewer } from './components/HedralViewer';


// Dev shell needs a full-height root to show the 3-column layout.
document.documentElement.style.height = '100%';
document.body.style.height = '100%';
document.body.style.margin = '0';


ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HedralViewer mode="standalone" />
  </React.StrictMode>
);


