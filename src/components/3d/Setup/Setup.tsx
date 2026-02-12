import Controls from './Controls/Controls';
import MainCamera from './Cameras/MainCamera';
import CameraRegistrar from './CameraRegistrar';
import Lighting from './Lighting';
import ShadowCatcher from './ShadowCatcher';
import Grid from './Grid';
import { VIEWPORT_BACKGROUND_HEX } from '@/components/Sidebars/Shared/sidebar-theme';

export default function Setup() {
  return (
    <>
      <color attach="background" args={[VIEWPORT_BACKGROUND_HEX]} />

      <Controls />
      <MainCamera />
      <CameraRegistrar />

      <Lighting />
      <ShadowCatcher />

      <Grid />
    </>
  );
}
