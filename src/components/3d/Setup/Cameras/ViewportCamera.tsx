import { PerspectiveCamera } from '@react-three/drei';

export default function ViewportCamera() {
  return (
    <>
      <PerspectiveCamera
        makeDefault
        // position={[199, 161, -193]}
        position={[141.85533457070193, -200.77208691137395, 88.02280565277437]}
        near={0.1}
        far={1000}
      />
    </>
  );
}
