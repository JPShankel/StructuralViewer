/**
 * Viewport panel: full-size container for the 3D viewer.
 */

import React, { useEffect, useMemo } from 'react';
import ViewportScene from '@/components/3d/ViewportScene';
import { ViewCubeOverlay } from '@/components/3d/Setup/ViewCubeOverlay';
import { getVisibilityBootstrapData } from '@/components/Sidebars/LeftSidebar/layers-index';
import { useEcsStore } from '@/contexts/ECSContext';
import { useClippingBoxStore } from '@/stores/clipping-box-store';
import { useLayersVisibilityStore } from '@/stores/layers-visibility-store';
import { useViewportRuntimeStore } from '@/stores/viewport-runtime-store';

export function ViewportPanel({ viewportId }: { viewportId: string }) {
  const camera = useViewportRuntimeStore((s) => s.runtimeByViewportId[viewportId]?.camera ?? null);
  const controls = useViewportRuntimeStore((s) => s.runtimeByViewportId[viewportId]?.controls ?? null);
  const viewportClippingEnabled = useClippingBoxStore(
    (s) => s.boxesByViewportId[viewportId]?.enabled ?? false
  );
  const setViewportClippingEnabled = useClippingBoxStore((s) => s.setEnabled);

  const styles = useMemo(() => {
    return {
      root: { width: '100%', height: '100%', position: 'relative' } as React.CSSProperties,
      controls: {
        position: 'absolute',
        top: 8,
        right: 8,
        zIndex: 10,
        pointerEvents: 'auto',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 8px',
        borderRadius: 8,
        border: '1px solid rgba(255,255,255,0.18)',
        background: 'rgba(15, 22, 37, 0.72)',
        color: '#e7eaf3',
        fontSize: 11,
      } as React.CSSProperties,
      checkboxLabel: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        cursor: 'pointer',
      } as React.CSSProperties,
      checkbox: {
        width: 13,
        height: 13,
        accentColor: '#7bdff2',
      } as React.CSSProperties,
    };
  }, []);

  const status = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const syncEntities = useLayersVisibilityStore((s) => s.syncEntities);

  useEffect(() => {
    if (status !== 'ready' || Object.keys(entitiesByApplicationId).length === 0) return;
    const { allEntityIds, defaultHiddenEntityIds } = getVisibilityBootstrapData(entitiesByApplicationId);
    if (allEntityIds.length === 0) return;
    syncEntities(viewportId, allEntityIds, defaultHiddenEntityIds);
  }, [viewportId, status, entitiesByApplicationId, syncEntities]);

  return (
    <div style={styles.root} id="viewport-panel-root">
      <div style={styles.controls}>
        <label style={styles.checkboxLabel}>
          <input
            type="checkbox"
            style={styles.checkbox}
            checked={viewportClippingEnabled}
            onChange={(e) => setViewportClippingEnabled(viewportId, e.target.checked)}
          />
          <span>Clip</span>
        </label>
      </div>
      <ViewportScene viewportId={viewportId} />
      <ViewCubeOverlay camera={camera} controls={controls} />
    </div>
  );
}


