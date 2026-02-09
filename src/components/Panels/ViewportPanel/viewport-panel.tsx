import React, { useMemo } from 'react';

import { Viewer } from '@/components/3d/Viewer';


export function ViewportPanel({ viewportId }: { viewportId: string }) {
  const styles = useMemo(() => {
    return {
      root: { width: '100%', height: '100%' } as React.CSSProperties,
    };
  }, []);

  return (
    <div style={styles.root} id="root">
      <Viewer />
    </div>
  );
}


