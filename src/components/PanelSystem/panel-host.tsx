import React, { useMemo } from 'react';
import type { PanelDefinition, PanelId } from './panel-types';

export function PanelHost<TProps>({
  panels,
  activePanelId,
  panelProps,
  className,
  style,
}: {
  panels: Array<PanelDefinition<TProps>>;
  activePanelId: PanelId;
  panelProps: TProps;
  className?: string;
  style?: React.CSSProperties;
}) {
  const activePanel = useMemo(
    () => panels.find((p) => p.id === activePanelId) ?? panels[0],
    [panels, activePanelId]
  );

  if (!activePanel) return null;

  return (
    <div className={className} style={{ width: '100%', height: '100%', ...style }}>
      {activePanel.render(panelProps)}
    </div>
  );
}


