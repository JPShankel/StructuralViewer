import React, { useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stats, View } from '@react-three/drei';
import { useControls } from 'leva';
import type { RefObject } from 'react';
import { useSelectionStore } from '@/contexts/SelectionContext';

function ClearFrame({ clearColor }: { clearColor: string }) {
  console.log('clearColor', clearColor);
  const gl = useThree((s) => s.gl);
  useFrame(() => {
    // Ensure scissor state from views doesn't leak into the clear.
    gl.setScissorTest(false);
    gl.setClearColor(clearColor, 1);
    gl.clear(true, true, true);
  }, 0);
  return null;
}

export function WorkspaceCanvasHost({
  eventSource
}: {
  /**
   * Element (or ref) that contains BOTH the HTML layout and the canvas.
   * Drei View uses this for correct pointer mapping.
   */
  eventSource: Parameters<typeof Canvas>[0]['eventSource'];
}) {
  const styles = useMemo(() => {
    return {
      canvas: {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        // Important: the HTML panel system sits above the canvas.
        // Events are connected to `eventSource`, not the canvas element itself.
        pointerEvents: 'none',
      } as React.CSSProperties,
    };
  }, []);

  const { performance } = useControls('Stats', {
    performance: true,
  });

  const clearSelected = useSelectionStore((s) => s.clearSelected);
  const setHovered = useSelectionStore((s) => s.setHovered);

  return (
    <Canvas
      // One shared WebGL context for all viewport Views.
      // style={styles.canvas}
      eventSource={eventSource}
      eventPrefix="client"
      shadows
      onPointerMissed={(e) => {
        // Clear selection when clicking empty space, but only when the click happened
        // inside an actual viewport <View> element (not on panel chrome like tabs/headers).
        if (e.type !== 'click') return;

        const x = (e as any)?.clientX as number | undefined;
        const y = (e as any)?.clientY as number | undefined;
        if (x == null || y == null) return;

        const elAtPoint = typeof document !== 'undefined' ? document.elementFromPoint(x, y) : null;
        const inViewport = !!elAtPoint?.closest?.('[data-viewport-view="true"]');
        if (!inViewport) return;

        clearSelected();
        setHovered(null);
      }}
    >
      <ClearFrame clearColor="#0b0f17" />
      {performance && (
        <Stats className="stats" parent={eventSource as RefObject<HTMLElement> | undefined} />
      )}
      <View.Port />
    </Canvas>
  );
}
