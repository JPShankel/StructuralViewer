import React from 'react';
import type { PanelTab, PanelType } from './workspace-types';
import { ViewportPanel } from '@/components/Panels/ViewportPanel/viewport-panel';

export interface PanelDefinition {
  type: PanelType;
  title: string;
  render: (tab: PanelTab) => React.ReactNode;
}

export const PANEL_REGISTRY: Record<PanelType, PanelDefinition> = {
  viewport: {
    type: 'viewport',
    title: 'Viewport',
    render: (tab) => <ViewportPanel viewportId={tab.id} />,
  },
};

export function getPanelDefinition(type: PanelType): PanelDefinition {
  return PANEL_REGISTRY[type];
}



