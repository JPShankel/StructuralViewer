/**
 * Viewport panel: full-size container for the 3D viewer.
 * Styling: inline styles via useMemo for controls and layout; root uses position relative for overlay.
 */
import React, { useMemo } from 'react';

import ViewportScene from '@/components/3d/ViewportScene';
import { SetClippingEnabledCommand, dispatchClippingCommand } from '@/core/clipping/commands';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import { useClippingBoxStore } from '@/stores/clipping-box-store';

export function ViewportPanel({ viewportId }: { viewportId: string }) {
  const viewportOptions = useViewOptionsStore(
    (s) => s.optionsByViewportId[viewportId] ?? { physical: true, analytical: false }
  );
  const setPhysicalForViewport = useViewOptionsStore((s) => s.setPhysicalForViewport);
  const setAnalyticalForViewport = useViewOptionsStore((s) => s.setAnalyticalForViewport);
  const clippingEnabled = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.enabled ?? false);
  const setClippingEnabled = useClippingBoxStore((s) => s.setEnabled);
  const physicalChecked = viewportOptions.physical;
  const analyticalChecked = viewportOptions.analytical;

  const styles = useMemo(() => {
    return {
      root: { width: '100%', height: '100%', position: 'relative' } as React.CSSProperties,
      controls: {
        position: 'absolute',
        top: 8,
        right: 8,
        zIndex: 2,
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
      checkboxRow: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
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
      divider: {
        width: 1,
        height: 16,
        background: 'rgba(255,255,255,0.2)',
        marginInline: 2,
      } as React.CSSProperties,
    };
  }, []);

  return (
    <div style={styles.root} id="viewport-panel-root">
      <div style={styles.controls}>
        <span>Geometry</span>
        <div style={styles.checkboxRow}>
          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              style={styles.checkbox}
              checked={physicalChecked}
              onChange={(e) => setPhysicalForViewport(viewportId, e.target.checked)}
            />
            <span>Physical</span>
          </label>
          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              style={styles.checkbox}
              checked={analyticalChecked}
              onChange={(e) => setAnalyticalForViewport(viewportId, e.target.checked)}
            />
            <span>Analytical</span>
          </label>
        </div>
        <div style={styles.divider} />
        <label style={styles.checkboxLabel}>
          <input
            type="checkbox"
            style={styles.checkbox}
            checked={clippingEnabled}
            onChange={(e) => {
              // Clip toggle is routed via command bus so UI toggles participate in undo/redo.
              dispatchClippingCommand(
                new SetClippingEnabledCommand(viewportId, clippingEnabled, e.target.checked, setClippingEnabled)
              );
            }}
          />
          <span>Clip</span>
        </label>
      </div>
      <ViewportScene viewportId={viewportId} />
    </div>
  );
}


