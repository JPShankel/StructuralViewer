import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { View } from '@react-three/drei';
import * as THREE from 'three';

import { ClippingBoxGizmo } from '@/components/Gizmos/ClippingBox';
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
}: {
  geometry: THREE.BufferGeometry;
  plane: THREE.Plane;
  renderOrder: number;
}) {
  return (
    <group dispose={null}>
      <mesh geometry={geometry} renderOrder={renderOrder}>
        <meshBasicMaterial {...MaterialSettings.baseMatSettings} {...MaterialSettings.mat0} clippingPlanes={[plane]} />
      </mesh>
      <mesh geometry={geometry} renderOrder={renderOrder}>
        <meshBasicMaterial {...MaterialSettings.baseMatSettings} {...MaterialSettings.mat1} clippingPlanes={[plane]} />
      </mesh>
    </group>
  );
}

function Clipper({ viewportId }: { viewportId: string }) {
  const gl = useThree((s) => s.gl);
  const initViewportBox = useClippingBoxStore((s) => s.initViewportBox);
  const enabled = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.enabled ?? false);
  const boxPosition = useClippingBoxStore(
    (s) => s.boxesByViewportId[viewportId]?.position ?? ([0, 0, 0.5] as [number, number, number])
  );

  const clipGeometry = useMemo(() => new THREE.TorusKnotGeometry(40, 15, 220, 60), []);
  const capPlaneGeometry = useMemo(() => new THREE.PlaneGeometry(400, 400), []);
  const clipPlanes = useMemo(
    () => [
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0),
      new THREE.Plane(new THREE.Vector3(0, -1, 0), 0),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), 0),
    ],
    []
  );
  const planeMeshesRef = useRef<Array<THREE.Mesh | null>>([]);
  const tempPoint = useMemo(() => new THREE.Vector3(), []);
  const tempLookAt = useMemo(() => new THREE.Vector3(), []);
  const TEST_PLANE_OFFSET = 20;

  useEffect(() => {
    initViewportBox(viewportId);
  }, [initViewportBox, viewportId]);

  useEffect(() => {
    return () => {
      capPlaneGeometry.dispose();
      clipGeometry.dispose();
    };
  }, [capPlaneGeometry, clipGeometry]);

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
    const activePosition =
      live?.dragging && live.dragObject
        ? live.dragObject.position
        : live?.dragging && live.transform
          ? {
              x: live.transform.position[0],
              y: live.transform.position[1],
              z: live.transform.position[2],
            }
          : { x: boxPosition[0], y: boxPosition[1], z: boxPosition[2] };

    if (clipPlanes[0]) clipPlanes[0].constant = activePosition.x + TEST_PLANE_OFFSET;
    if (clipPlanes[1]) clipPlanes[1].constant = activePosition.y + TEST_PLANE_OFFSET;
    if (clipPlanes[2]) clipPlanes[2].constant = activePosition.z + TEST_PLANE_OFFSET;

    for (let i = 0; i < clipPlanes.length; i++) {
      const plane = clipPlanes[i];
      const planeMesh = planeMeshesRef.current[i];
      if (!plane || !planeMesh) continue;
      plane.coplanarPoint(tempPoint);
      planeMesh.position.copy(tempPoint);
      tempLookAt.copy(tempPoint).sub(plane.normal);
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
              <PlaneStencilGroup geometry={clipGeometry} plane={plane} renderOrder={renderOrder} />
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

      <mesh geometry={clipGeometry} castShadow>
        <meshStandardMaterial clippingPlanes={enabled ? clipPlanes : []} {...MaterialSettings.mainMaterialA} />
      </mesh>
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
