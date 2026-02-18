import { Canvas } from '@react-three/fiber';
import { Stats, View } from '@react-three/drei';
import { Leva, useControls } from 'leva';
import type { RefObject } from 'react';
import { useSelectionStore } from '@/stores/selection-store';

export function WorkspaceClippingCanvasHost({
  eventSource,
}: {
  /**
   * Element (or ref) that contains BOTH the HTML layout and the canvas.
   * Drei View uses this for correct pointer mapping.
   */
  eventSource: Parameters<typeof Canvas>[0]['eventSource'];
}) {
  const { performance } = useControls('Stats', {
    performance: true,
  });

  const clearSelected = useSelectionStore((s) => s.clearSelected);
  const setHovered = useSelectionStore((s) => s.setHovered);

  return (
    <>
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
        titleBar={{
          drag: true,
          filter: true,
          position: { x: -40, y: 700 }, // lower position so its not blocked by Needle Inspector
        }}
      />
      <Canvas
        // Dedicated clipping mode canvas (sample parity): continuous rendering.
        gl={{ stencil: true }}
        onCreated={(state) => {
          state.gl.localClippingEnabled = true;
        }}
        eventSource={eventSource}
        eventPrefix="client"
        onPointerMissed={(e) => {
          if (e.type !== 'click') return;

          const x = (e as any)?.clientX as number | undefined;
          const y = (e as any)?.clientY as number | undefined;
          if (x == null || y == null) return;

          const elAtPoint =
            typeof document !== 'undefined' ? document.elementFromPoint(x, y) : null;
          const inViewport = !!elAtPoint?.closest?.('[data-viewport-view="true"]');
          if (!inViewport) return;

          clearSelected();
          setHovered(null);
        }}
        shadows={false}
        frameloop="always"
      >
        {performance && (
          <Stats className="stats" parent={eventSource as RefObject<HTMLElement> | undefined} />
        )}
        <View.Port />
      </Canvas>
    </>
  );
}

