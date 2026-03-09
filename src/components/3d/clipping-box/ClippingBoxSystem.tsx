import { useState } from 'react';
import { useClippingBoxStore } from '@/stores/clipping-box-store';
import { ClippingBoxGizmo } from './clipping-box-gizmo';
import { ClippingController } from './clipping-controller';

export default function ClippingBoxSystem({ viewportId }: { viewportId: string }) {
  const [isAutoFitting, setIsAutoFitting] = useState(false);
  const autoFitPending = useClippingBoxStore((s) => s.autoFitPendingByViewportId[viewportId] ?? false);
  const hideGizmo = autoFitPending || isAutoFitting;

  return (
    <>
      <ClippingBoxGizmo viewportId={viewportId} hidden={hideGizmo} />
      <ClippingController viewportId={viewportId} onAutoFitStateChange={setIsAutoFitting} />
    </>
  );
}
