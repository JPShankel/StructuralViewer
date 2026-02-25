import { Canvas, useThree } from '@react-three/fiber';
import { Stats, View } from '@react-three/drei';
import { Leva, useControls } from 'leva';
import { useEffect } from 'react';
import type { RefObject } from 'react';
import { useCameraSnapshotStore } from '@/stores/camera-snapshot-store';
import { useSelectionStore } from '@/stores/selection-store';

/** When a view is applied we request invalidate; this runs inside Canvas and triggers a frame (frameloop="demand"). */
function InvalidateOnViewApply() {
  const invalidate = useThree((s) => s.invalidate);
  const invalidateRequestToken = useCameraSnapshotStore((s) => s.invalidateRequestToken);
  useEffect(() => {
    invalidate();
  }, [invalidateRequestToken, invalidate]);
  return null;
}


export function WorkspaceCanvasHost({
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
        // One shared WebGL context for all viewport Views.
        eventSource={eventSource}
        eventPrefix="client"
        onPointerMissed={(e) => {
          // Clear selection when clicking empty space, but only when the click happened
          // inside an actual viewport <View> element (not on panel chrome like tabs/headers).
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
        // This is important for performance.
        frameloop="demand"
      >
        <InvalidateOnViewApply />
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
        
        Put shared 3D content inside the <View> subtree instead (e.g. `ViewportScene`),
        and keep per-view-only things (camera/controls) inside `ViewportScene`.
        */}
      </Canvas>
    </>
  );
}
