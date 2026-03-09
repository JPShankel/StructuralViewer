import { ClippingBoxGizmo } from './clipping-box-gizmo';
import { ClippingController } from './clipping-controller';

export default function ClippingBoxSystem({ viewportId }: { viewportId: string }) {
  return (
    <>
      <ClippingBoxGizmo viewportId={viewportId} />
      <ClippingController viewportId={viewportId} />
    </>
  );
}
