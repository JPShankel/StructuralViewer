import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/main.css'

import { HedralViewer } from './components/HedralViewer';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HedralViewer mode="standalone" />
  </React.StrictMode>
);


