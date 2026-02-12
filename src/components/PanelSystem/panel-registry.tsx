import React from 'react';
import type { PanelId, PanelTab, PanelType } from './workspace-types';
import { ViewportPanel } from '@/components/Panels/ViewportPanel/viewport-panel';

export interface PanelDefinition {
  type: PanelType;
  title: string;
  render: (tab: PanelTab, panelId: PanelId) => React.ReactNode;
}

export const PANEL_REGISTRY: Record<PanelType, PanelDefinition> = {
  viewport: {
    type: 'viewport',
    title: 'Viewport',
    render: (tab, panelId) => (
      <ViewportPanel key={`${panelId}-${tab.id}`} viewportId={tab.id} panelId={panelId} />
    ),
  },
};

export function getPanelDefinition(type: PanelType): PanelDefinition {
  return PANEL_REGISTRY[type];
}



