import React, { useMemo, useRef } from 'react';
import { Leva } from 'leva';
import { Stats } from '@react-three/drei';
import { useControls } from 'leva';

import { Canvas } from '@react-three/fiber';
import { useSelectionStore } from '@/contexts/SelectionContext';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

import Scene from './Scene';


export function Viewer() {
  const styles = useMemo(() => {
    return {
      overlay: {
        position: 'absolute' as const,
        top: 10,
        left: 10,
        padding: '6px 10px',
        borderRadius: 10,
        background: `oklch(0.2223 0.0060 271.1393 / 0.85)`,
        border: `1px solid ${sidebarTheme.borderSubtle}`,
        color: sidebarTheme.foreground,
        fontSize: 12,
        backdropFilter: 'blur(6px)',
        userSelect: 'none' as const,
        pointerEvents: 'none' as const,
      } as React.CSSProperties,
      canvasWrap: {
        width: '100%',
        height: '100%',
        position: 'relative' as const,
      } as React.CSSProperties,
    };
  }, []);

  const canvasWrapref = useRef<HTMLDivElement>(null!);

  const clearSelected = useSelectionStore((s) => s.clearSelected);
  const setHovered = useSelectionStore((s) => s.setHovered);

  const { performance } = useControls('Stats', {
    performance: true,
  });

  return (
    <div
      style={styles.canvasWrap}
      onPointerLeave={() => setHovered(null)}
      id="canvasWrap"
      ref={canvasWrapref}
    >
      <Leva
        collapsed={true}
        oneLineLabels={false}
        flat={true}
        theme={{
          sizes: {
            titleBarHeight: '28px',
          },
          fontSizes: {
            root: '10px',
          },
        }}
      />
      <Canvas
        shadows
        // gl={{ antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={(e) => {
          // Clear selection when clicking empty space (left click only).
          if (e.type === 'click' && (e as unknown as { button?: number }).button === 0) {
            clearSelected();
            setHovered(null);
          }
        }}
      >
        {performance && (
          <Stats className="stats" parent={canvasWrapref as React.RefObject<HTMLElement>} />
        )}

        <Scene />
      </Canvas>
      <div style={styles.overlay}>Viewport panel (R3F): orbit + grid</div>
    </div>
  );
}
