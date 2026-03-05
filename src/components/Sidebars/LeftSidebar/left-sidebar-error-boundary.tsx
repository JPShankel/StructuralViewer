import { Component, type ErrorInfo, type ReactNode } from 'react';
import { leftSidebarSectionTitle, leftSidebarHelp } from '../Shared/sidebar-styles';

interface TabContentErrorBoundaryProps {
  tabLabel: string;
  children: ReactNode;
}

interface TabContentErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface TabContentErrorBoundaryUIProps {
  tabLabel: string;
  hasError: boolean;
  children: ReactNode;
}

function TabContentErrorBoundaryUI({ tabLabel, hasError, children }: TabContentErrorBoundaryUIProps): ReactNode {
  if (hasError) {
    return (
      <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={leftSidebarSectionTitle}>{tabLabel}</div>
        <div style={leftSidebarHelp}>
          This tab failed to load. Refresh the page or try another tab.
        </div>
      </div>
    );
  }
  return children;
}

/**
 * Error boundary for left sidebar tab content. Isolates failures so one tab cannot crash the whole sidebar.
 * Uses a class only for React's error boundary API; UI is rendered by a function component.
 */
export class TabContentErrorBoundary extends Component<TabContentErrorBoundaryProps, TabContentErrorBoundaryState> {
  override state: TabContentErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): TabContentErrorBoundaryState {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[LeftSidebar] Tab content error:', this.props.tabLabel, error, errorInfo);
  }

  override render(): ReactNode {
    return (
      <TabContentErrorBoundaryUI
        tabLabel={this.props.tabLabel}
        hasError={this.state.hasError}
      >
        {this.props.children}
      </TabContentErrorBoundaryUI>
    );
  }
}
