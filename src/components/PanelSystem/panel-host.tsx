import React, { useMemo } from 'react';
import type { PanelDefinition, PanelId } from './panel-types';

export function PanelHost<TProps>({
  panels,
  activePanelId,
  panelProps,
  className,
}: {
  panels: Array<PanelDefinition<TProps>>;
  activePanelId: PanelId;
  panelProps: TProps;
  className?: string;
}) {
  const activePanel = useMemo(
    () => panels.find((p) => p.id === activePanelId) ?? panels[0],
    [panels, activePanelId]
  );

  if (!activePanel) return null;

  return <div className={className}>{activePanel.render(panelProps)}</div>;
}


