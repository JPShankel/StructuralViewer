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
  clipIntersection,
}: {
  geometry: THREE.BufferGeometry;
  plane: THREE.Plane;
  renderOrder: number;
  clipIntersection: boolean;
}) {
  return (
    <group dispose={null}>
      <mesh geometry={geometry} renderOrder={renderOrder}>
        <meshBasicMaterial
          {...MaterialSettings.baseMatSettings}
          {...MaterialSettings.mat0}
          clippingPlanes={[plane]}
          clipIntersection={clipIntersection}
        />
      </mesh>
      <mesh geometry={geometry} renderOrder={renderOrder}>
        <meshBasicMaterial
          {...MaterialSettings.baseMatSettings}
          {...MaterialSettings.mat1}
          clippingPlanes={[plane]}
          clipIntersection={clipIntersection}
        />
      </mesh>
    </group>
  );
}

function Clipper({ viewportId }: { viewportId: string }) {
  const gl = useThree((s) => s.gl);
  const initViewportBox = useClippingBoxStore((s) => s.initViewportBox);
  const enabled = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.enabled ?? false);
  const boxPosition = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.position ?? ([0, 0, 0] as [number, number, number]));
  const boxRotation = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.rotation ?? ([0, 0, 0] as [number, number, number]));
  const boxSize = useClippingBoxStore(
    (s) => s.boxesByViewportId[viewportId]?.size ?? ([100, 100, 20] as [number, number, number])
  );
  const boxMode = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.mode ?? 'inside');

  const clipGeometry = useMemo(() => new THREE.TorusKnotGeometry(40, 15, 220, 60), []);
  const capPlaneGeometry = useMemo(() => new THREE.PlaneGeometry(400, 400), []);
  const clipPlanes = useMemo(
    () =>
      Array.from({ length: 6 }, () => {
        return new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
      }),
    []
  );
  const planeMeshesRef = useRef<Array<THREE.Mesh | null>>([]);
  const tempPoint = useMemo(() => new THREE.Vector3(), []);
  const tempLookAt = useMemo(() => new THREE.Vector3(), []);
  const clipIntersectionRef = useRef(false);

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
    const activeTransform =
      live?.dragging && live.dragObject
        ? {
            position: [live.dragObject.position.x, live.dragObject.position.y, live.dragObject.position.z] as [
              number,
              number,
              number,
            ],
            rotation: [live.dragObject.rotation.x, live.dragObject.rotation.y, live.dragObject.rotation.z] as [
              number,
              number,
              number,
            ],
            size: [live.dragObject.scale.x, live.dragObject.scale.y, live.dragObject.scale.z] as [number, number, number],
          }
        : live?.dragging && live.transform
          ? live.transform
          : { position: boxPosition, rotation: boxRotation, size: boxSize };
    const { planes, clipIntersection } = makeClippingPlanesFromBox(activeTransform, boxMode);
    clipIntersectionRef.current = clipIntersection;
    for (let i = 0; i < clipPlanes.length; i++) {
      const targetPlane = clipPlanes[i];
      const srcPlane = planes[i];
      if (!targetPlane || !srcPlane) continue;
      targetPlane.copy(srcPlane);
    }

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
              <PlaneStencilGroup
                geometry={clipGeometry}
                plane={plane}
                renderOrder={renderOrder}
                clipIntersection={clipIntersectionRef.current}
              />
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
                  clipIntersection={clipIntersectionRef.current}
                />
              </mesh>
            </group>
          );
        })}

      <mesh geometry={clipGeometry} castShadow>
        <meshStandardMaterial
          clippingPlanes={enabled ? clipPlanes : []}
          clipIntersection={clipIntersectionRef.current}
          {...MaterialSettings.mainMaterialA}
        />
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
