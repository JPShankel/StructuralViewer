import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stats, View } from '@react-three/drei';
import { useControls } from 'leva';
import type { RefObject } from 'react';
import { useSelectionStore } from '@/contexts/SelectionContext';

function ClearFrame({ clearColor }: { clearColor: string }) {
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
  const { performance } = useControls('Stats', {
    performance: true,
  });

  const clearSelected = useSelectionStore((s) => s.clearSelected);
  const setHovered = useSelectionStore((s) => s.setHovered);

  return (
    <Canvas
      // One shared WebGL context for all viewport Views.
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
        // Stats belong on the global Canvas: all views share one WebGL renderer + frame loop,
        // so per-view Stats would mostly duplicate the same numbers.
        <Stats className="stats" parent={eventSource as RefObject<HTMLElement> | undefined} />
      )}
      <View.Port />

      {/*
        ⚠️ IMPORTANT (drei <View>):

        This Canvas is a *shared renderer* for many viewport <View> rectangles.
        <View.Port /> renders the *virtual scenes created by each <View>* (scissored per viewport).

        That means: if you add meshes/lights/etc directly under this Canvas, they go into the
        Canvas' *default scene* and generally WILL NOT show up inside the viewport Views.

        Put shared 3D content inside the <View> subtree instead (e.g. `SharedSceneContent`),
        and keep per-view-only things (camera/controls) inside `ViewportView`.
      */}
    </Canvas>
  );
}
