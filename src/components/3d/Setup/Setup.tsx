import Controls from './Controls/Controls';
import MainCamera from './Cameras/MainCamera';
import Lighting from './Lighting';
import ShadowCatcher from './ShadowCatcher';
import Grid from './Grid';

export default function Setup() {
  return (
    <>
      <Controls />
      <MainCamera />

      <Lighting />
      <ShadowCatcher />

      <Grid />
    </>
  );
}
