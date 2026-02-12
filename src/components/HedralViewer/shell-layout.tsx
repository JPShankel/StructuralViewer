import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LeftSidebar } from '@/components/Sidebars/LeftSidebar/left-sidebar';
import { RightSidebar } from '@/components/Sidebars/RightSidebar/right-sidebar';
import { CentralPanel } from '@/components/Panels/CentralPanel/central-panel';
import { ActivePanelProvider } from '@/contexts/ActivePanelContext';
import { ViewportCameraProvider } from '@/contexts/ViewportCameraContext';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export interface ShellLayoutProps {
  rootHeight: '100%' | '100vh';
  showLeftSidebar?: boolean;
  showRightSidebar?: boolean;
}

export function ShellLayout({
  rootHeight,
  showLeftSidebar = true,
  showRightSidebar = true,
}: ShellLayoutProps) {
  const [isRightOpen, setIsRightOpen] = useState(() => showRightSidebar);
  const [leftWidth, setLeftWidth] = useState(300);
  const [rightWidth, setRightWidth] = useState(340);

  const dragRef = useRef<
    | { kind: 'left'; startX: number; startWidth: number }
    | { kind: 'right'; startX: number; startWidth: number }
    | null
  >(null);

  const onPointerMove = useCallback((e: PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;

    const dx = e.clientX - drag.startX;
    if (drag.kind === 'left') {
      setLeftWidth(clamp(drag.startWidth + dx, 220, 520));
    } else {
      // Handle is on the left edge of the right sidebar:
      // moving mouse left (dx < 0) should increase sidebar width.
      setRightWidth(clamp(drag.startWidth - dx, 260, 680));
    }
  }, []);

  const endDrag = useCallback(() => {
    dragRef.current = null;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  }, [onPointerMove]);

  const beginDrag = useCallback(
    (kind: 'left' | 'right') => (e: React.PointerEvent) => {
      // Left button only
      if (e.button !== 0) return;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

      dragRef.current =
        kind === 'left'
          ? { kind, startX: e.clientX, startWidth: leftWidth }
          : { kind, startX: e.clientX, startWidth: rightWidth };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    },
    [endDrag, leftWidth, onPointerMove, rightWidth]
  );

  // Cleanup global event listeners on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  }, [onPointerMove, endDrag]);

  const styles = useMemo(() => {
    return {
      root: {
        width: '100%',
        height: rootHeight,
        display: 'flex',
        background: sidebarTheme.appBackground,
        color: sidebarTheme.foreground,
        fontFamily: sidebarTheme.fontFamily,
      } as React.CSSProperties,
      left: {
        width: leftWidth,
        flex: '0 0 auto',
        padding: sidebarTheme.padding,
        background: sidebarTheme.appBackground,
      } as React.CSSProperties,
      handle: {
        width: 6,
        flex: '0 0 auto',
        cursor: 'col-resize',
        background: 'transparent',
        touchAction: 'none',
      } as React.CSSProperties,
      handleLine: {
        width: 2,
        height: '100%',
        margin: '0 auto',
        background: sidebarTheme.borderSubtle,
        borderRadius: 999,
      } as React.CSSProperties,
      center: {
        flex: '1 1 auto',
        minWidth: 0,
        background: sidebarTheme.appBackground,
      } as React.CSSProperties,
      right: {
        width: rightWidth,
        flex: '0 0 auto',
        padding: sidebarTheme.padding,
        background: sidebarTheme.appBackground,
      } as React.CSSProperties,
    };
  }, [leftWidth, rightWidth, rootHeight]);

  const rightSidebarOpen = showRightSidebar ? isRightOpen : false;

  return (
    <ActivePanelProvider>
      <ViewportCameraProvider>
      <div style={styles.root}>
        {showLeftSidebar && (
        <>
          <div style={styles.left}>
            <LeftSidebar />
          </div>

          <div
            style={styles.handle}
            role="separator"
            aria-label="Resize left sidebar"
            aria-orientation="vertical"
            onPointerDown={beginDrag('left')}
          >
            <div style={styles.handleLine} />
          </div>
        </>
      )}

      <div style={styles.center}>
        <CentralPanel
          rightSidebarOpen={rightSidebarOpen}
          onToggleRightSidebar={
            showRightSidebar ? () => setIsRightOpen((v) => !v) : undefined
          }
        />
      </div>

      {showRightSidebar && rightSidebarOpen && (
        <>
          <div
            style={styles.handle}
            role="separator"
            aria-label="Resize right sidebar"
            aria-orientation="vertical"
            onPointerDown={beginDrag('right')}
          >
            <div style={styles.handleLine} />
          </div>
          <div style={styles.right}>
            <RightSidebar onClose={() => setIsRightOpen(false)} />
          </div>
        </>
      )}
      </div>
      </ViewportCameraProvider>
    </ActivePanelProvider>
  );
}

