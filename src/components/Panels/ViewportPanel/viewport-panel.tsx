import React, { useMemo, useRef } from 'react';
import { Leva } from 'leva'
import { Stats } from '@react-three/drei'
import { useControls } from 'leva'

import { Canvas } from '@react-three/fiber';
import { useSelectionStore } from '@/contexts/SelectionContext';

import Scene from '@/components/3d/Scene';

// Placeholder demo object removed once ECS geometry visualizer is wired.

export function ViewportPanel({ viewportId }: { viewportId: string }) {
  const styles = useMemo(() => {
    return {
      root: { width: '100%', height: '100%' } as React.CSSProperties,
      overlay: {
        position: 'absolute' as const,
        top: 10,
        left: 10,
        padding: '6px 10px',
        borderRadius: 10,
        background: 'rgba(15, 22, 37, 0.75)',
        border: '1px solid rgba(255,255,255,0.08)',
        color: 'rgba(231,234,243,0.85)',
        fontSize: 12,
        backdropFilter: 'blur(6px)',
        userSelect: 'none' as const,
        pointerEvents: 'none' as const,
      },
      canvasWrap: { width: '100%', height: '100%', position: 'relative' as const } as React.CSSProperties,
    };
  }, []);

  const canvasWrapref = useRef<HTMLDivElement>(null!);

  const clearSelected = useSelectionStore((s) => s.clearSelected);
  const setHovered = useSelectionStore((s) => s.setHovered);

  const { performance } = useControls('Stats', {
    performance: true,
  })

  return (
    <div style={styles.root} id="root">
      <div style={styles.canvasWrap} onPointerLeave={() => setHovered(null)} id="canvasWrap" ref={canvasWrapref}>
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
    </div>
  );
}


