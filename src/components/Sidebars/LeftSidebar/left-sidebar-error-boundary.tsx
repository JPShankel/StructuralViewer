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

/**
 * Error boundary for left sidebar tab content. Isolates failures so one tab cannot crash the whole sidebar.
 */
export class TabContentErrorBoundary extends Component<TabContentErrorBoundaryProps, TabContentErrorBoundaryState> {
  constructor(props: TabContentErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): TabContentErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[LeftSidebar] Tab content error:', this.props.tabLabel, error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={leftSidebarSectionTitle}>{this.props.tabLabel}</div>
          <div style={leftSidebarHelp}>
            This tab failed to load. Refresh the page or try another tab.
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
