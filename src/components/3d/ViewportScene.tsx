import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { View } from '@react-three/drei';
import * as THREE from 'three';

import { ClippingBoxGizmo } from '@/components/Gizmos/ClippingBox';
import { makeClippingPlanesFromBox } from '@/core/clipping/clipping-box-planes';
import { getLiveClippingTransform } from '@/core/clipping/clipping-live-transform';
import { useClippingBoxStore } from '@/stores/clipping-box-store';
import Setup from './Setup/Setup';

const MaterialSettings = {
  baseMatSettings: {
    depthWrite: false,
    depthTest: false,
    colorWrite: false,
    stencilWrite: true,
    stencilFunc: THREE.AlwaysStencilFunc,
  },
  mat0: {
    side: THREE.BackSide,
    stencilFail: THREE.IncrementWrapStencilOp,
    stencilZFail: THREE.IncrementWrapStencilOp,
    stencilZPass: THREE.IncrementWrapStencilOp,
  },
  mat1: {
    side: THREE.FrontSide,
    stencilFail: THREE.DecrementWrapStencilOp,
    stencilZFail: THREE.DecrementWrapStencilOp,
    stencilZPass: THREE.DecrementWrapStencilOp,
  },
  mainMaterialA: {
    color: '#66ccff',
    metalness: 0.1,
    roughness: 0.7,
    clipShadows: true,
    shadowSide: THREE.DoubleSide,
  },
  mainMaterialB: {
    color: '#ff9966',
  },
  planeMaterial: {
    color: '#f5d142',
    roughness: 0.75,
    stencilWrite: true,
    stencilRef: 0,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.ReplaceStencilOp,
    stencilZFail: THREE.ReplaceStencilOp,
    stencilZPass: THREE.ReplaceStencilOp,
  },
} as const;

function PlaneStencilGroup({
  geometry,
  plane,
  renderOrder,
  position,
}: {
  geometry: THREE.BufferGeometry;
  plane: THREE.Plane;
  renderOrder: number;
  position: [number, number, number];
}) {
  return (
    <group dispose={null}>
      <mesh geometry={geometry} position={position} renderOrder={renderOrder}>
        <meshBasicMaterial {...MaterialSettings.baseMatSettings} {...MaterialSettings.mat0} clippingPlanes={[plane]} />
      </mesh>
      <mesh geometry={geometry} position={position} renderOrder={renderOrder}>
        <meshBasicMaterial {...MaterialSettings.baseMatSettings} {...MaterialSettings.mat1} clippingPlanes={[plane]} />
      </mesh>
    </group>
  );
}

function Clipper({ viewportId }: { viewportId: string }) {
  const gl = useThree((s) => s.gl);
  const initViewportBox = useClippingBoxStore((s) => s.initViewportBox);
  const enabled = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.enabled ?? false);
  const position = useClippingBoxStore(
    (s) => s.boxesByViewportId[viewportId]?.position ?? ([0, 0, 0.5] as [number, number, number])
  );
  const rotation = useClippingBoxStore(
    (s) => s.boxesByViewportId[viewportId]?.rotation ?? ([0, 0, 0] as [number, number, number])
  );
  const size = useClippingBoxStore(
    (s) => s.boxesByViewportId[viewportId]?.size ?? ([100, 100, 20] as [number, number, number])
  );
  const persistedTransform = useMemo(() => ({ position, rotation, size }), [position, rotation, size]);

  const meshDefs = useMemo(
    () => [
      {
        key: 'clip-test-a',
        geometry: new THREE.BoxGeometry(80, 80, 20),
        position: [-30, 0, 10] as [number, number, number],
        kind: 'standard' as const,
      },
      {
        key: 'clip-test-b',
        geometry: new THREE.BoxGeometry(80, 80, 20),
        position: [30, 0, 10] as [number, number, number],
        kind: 'lambert' as const,
      },
    ],
    []
  );
  const capPlaneGeometry = useMemo(() => new THREE.PlaneGeometry(400, 400), []);
  const clipPlanes = useMemo(
    () => Array.from({ length: 6 }, () => new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)),
    []
  );
  const planeMeshesRef = useRef<Array<THREE.Mesh | null>>([]);
  const tempPoint = useMemo(() => new THREE.Vector3(), []);
  const tempLookAt = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    initViewportBox(viewportId);
  }, [initViewportBox, viewportId]);

  useEffect(() => {
    return () => {
      capPlaneGeometry.dispose();
      meshDefs.forEach((m) => m.geometry.dispose());
    };
  }, [capPlaneGeometry, meshDefs]);

  useEffect(() => {
    if (gl instanceof THREE.WebGLRenderer) {
      gl.localClippingEnabled = enabled;
    }
  }, [enabled, gl]);

  useFrame(() => {
    if (!(gl instanceof THREE.WebGLRenderer)) return;
    gl.localClippingEnabled = enabled;
    if (!enabled) return;

    const live = getLiveClippingTransform(viewportId);
    const activeTransform = live?.dragging && live.transform ? live.transform : persistedTransform;
    const { planes } = makeClippingPlanesFromBox(activeTransform, 'inside');

    for (let i = 0; i < clipPlanes.length; i++) {
      clipPlanes[i].copy(planes[i]);
      const planeMesh = planeMeshesRef.current[i];
      if (!planeMesh) continue;
      clipPlanes[i].coplanarPoint(tempPoint);
      planeMesh.position.copy(tempPoint);
      tempLookAt.copy(tempPoint).sub(clipPlanes[i].normal);
      planeMesh.lookAt(tempLookAt);
    }
  });

  return (
    <group name="sample-stencil-clipper">
      {enabled &&
        clipPlanes.map((plane, index) => {
          const renderOrder = index + 1;
          return (
            <group key={`plane-${index}`}>
              {meshDefs.map((m) => (
                <PlaneStencilGroup
                  key={`${m.key}-stencil-${index}`}
                  geometry={m.geometry}
                  plane={plane}
                  renderOrder={renderOrder}
                  position={m.position}
                />
              ))}
              <mesh
                geometry={capPlaneGeometry}
                renderOrder={renderOrder + 0.1}
                onAfterRender={(renderer: THREE.WebGLRenderer) => renderer.clearStencil()}
                ref={(el) => {
                  planeMeshesRef.current[index] = el;
                }}
              >
                <meshStandardMaterial
                  {...MaterialSettings.planeMaterial}
                  clippingPlanes={clipPlanes.filter((_p, i) => i !== index)}
                />
              </mesh>
            </group>
          );
        })}

      {meshDefs.map((m) => (
        <mesh key={m.key} geometry={m.geometry} position={m.position} castShadow>
          {m.kind === 'standard' ? (
            <meshStandardMaterial
              clippingPlanes={enabled ? clipPlanes : []}
              {...MaterialSettings.mainMaterialA}
            />
          ) : (
            <meshLambertMaterial clippingPlanes={enabled ? clipPlanes : []} {...MaterialSettings.mainMaterialB} />
          )}
        </mesh>
      ))}
    </group>
  );
}

export default function ViewportScene({ viewportId }: { viewportId: string }) {
  return (
    <View
      // Important: this is an HTML tracking element that defines the scissor rect.
      // It must take up the full viewport panel area.
      style={{ width: '100%', height: '100%', background: 'transparent' }}
      // Keep a stable id for debugging / querying.
      id={`viewport-view-${viewportId}`}
      // Used to distinguish real viewport views from other elements (e.g. #viewport-container).
      data-viewport-view="true"
    >
      <Setup />
      <ClippingBoxGizmo viewportId={viewportId} />
      <Clipper viewportId={viewportId} />
    </View>
  );
}
