import React, { useMemo } from 'react';

import { ViewportView } from '@/components/3d/viewport-view';

export function ViewportPanel({ viewportId }: { viewportId: string }) {
  const styles = useMemo(() => {
    return {
      root: { width: '100%', height: '100%' } as React.CSSProperties,
    };
  }, []);

  return (
    <div style={styles.root} id="viewport-panel-root">
      <ViewportView viewportId={viewportId} />
    </div>
  );
}


