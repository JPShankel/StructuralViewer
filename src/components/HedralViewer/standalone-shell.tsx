import React, { useMemo, useState } from 'react';
import { LeftSidebar } from '@/components/Sidebars/LeftSidebar/left-sidebar';
import { RightSidebar } from '@/components/Sidebars/RightSidebar/right-sidebar';
import { CentralPanel } from '@/components/Panels/CentralPanel/central-panel';

export function StandaloneShell() {
  const [isRightOpen, setIsRightOpen] = useState(true);

  const styles = useMemo(() => {
    const border = '1px solid rgba(255,255,255,0.08)';
    return {
      root: {
        width: '100%',
        height: '100%',
        display: 'flex',
        background: '#0b0f17',
        color: '#e7eaf3',
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
      } as React.CSSProperties,
      left: {
        width: 300,
        flex: '0 0 auto',
        borderRight: border,
        background: '#0f1625',
      } as React.CSSProperties,
      center: {
        flex: '1 1 auto',
        minWidth: 0,
        background: '#0b0f17',
      } as React.CSSProperties,
      right: {
        width: 340,
        flex: '0 0 auto',
        borderLeft: border,
        background: '#0f1625',
      } as React.CSSProperties,
    };
  }, []);

  return (
    <div style={styles.root}>
      <div style={styles.left}>
        <LeftSidebar />
      </div>

      <div style={styles.center}>
        <CentralPanel
          rightSidebarOpen={isRightOpen}
          onToggleRightSidebar={() => setIsRightOpen((v) => !v)}
        />
      </div>

      {isRightOpen && (
        <div style={styles.right}>
          <RightSidebar onClose={() => setIsRightOpen(false)} />
        </div>
      )}
    </div>
  );
}


