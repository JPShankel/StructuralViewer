/* eslint-disable react/no-unknown-property */
import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';

function Loading() {
  const { invalidate, camera } = useThree();

  const loadingGroup = useRef<any>(null);
  const loader = useRef<any>(null);

  useFrame(() => {
    if (loader.current) {
      loader.current.rotation.z -= 0.06;
    loadingGroup.current.lookAt(camera.position);
      invalidate();
    }
  });

  return (
    <group ref={loadingGroup} position={[0, 0, 50]} rotation={[Math.PI / 2, 0, 0]} scale={0.5}>
      <mesh ref={loader}>
        <torusGeometry attach="geometry" args={[20, 2, 30, 70, (Math.PI * 2) / 2]} />
        <meshBasicMaterial attach="material" side={THREE.DoubleSide} color={'white'} />
      </mesh>
      <Text color={'white'} anchorX={'center'} anchorY={'middle'} fontSize={6}>
        Loading...
      </Text>
    </group>
  );
}

export default Loading;
