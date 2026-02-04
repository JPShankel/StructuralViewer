import type React from 'react';

export type PanelId = string;

export interface PanelDefinition<TProps = unknown> {
  id: PanelId;
  title: string;
  /**
   * Render function so we can swap panels dynamically without coupling the host
   * to a specific component tree.
   */
  render: (props: TProps) => React.ReactNode;
}


