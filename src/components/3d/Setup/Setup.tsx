import Controls from './Controls/Controls';
import ViewportCamera from './Cameras/ViewportCamera';
import Lighting from './Lighting';
// import ShadowCatcher from './ShadowCatcher';
import Grid from './Grid';
import { VIEWPORT_BACKGROUND_HEX } from '@/components/Sidebars/Shared/sidebar-styles';

export default function Setup({ viewportId }: { viewportId: string }) {
  return (
    <>
      <color attach="background" args={[VIEWPORT_BACKGROUND_HEX]} />
      <Grid />
      <Lighting />
      {/* set shadows={true} on the Canvas to enable shadows */}
      {/* <ShadowCatcher /> */}

<<<<<<< HEAD
      <ViewportCamera />
=======
      <ViewportCamera viewportId={viewportId} />
>>>>>>> main
      <Controls viewportId={viewportId} />
    </>
  );
}
