import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { useThree } from '@react-three/fiber';

import { useClippingBoxStore, useGizmoKeyboardShortcuts } from '@/stores/clipping-box-store';
import {
  beginLiveClippingDrag,
  endLiveClippingDrag,
  setLiveClippingDragObject,
  updateLiveClippingTransform,
} from '@/core/clipping/clipping-live-transform';

function useStableEdgesGeometry() {
  return useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const edges = new THREE.EdgesGeometry(box);
    // We can dispose the BoxGeometry immediately; EdgesGeometry keeps its own buffer attributes.
    box.dispose();
    return edges;
  }, []);
}

export function ClippingBoxGizmo({ viewportId }: { viewportId: string }) {
  type AxisKey = 'x' | 'y' | 'z';
  type FaceKey = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';
  type HandleKey = AxisKey | FaceKey;

  const initViewportBox = useClippingBoxStore((s) => s.initViewportBox);
  const setTransform = useClippingBoxStore((s) => s.setTransform);
  const gizmoToolMode = useClippingBoxStore((s) => s.gizmoToolMode);

  const box = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]);

  useEffect(() => {
    initViewportBox(viewportId);
  }, [initViewportBox, viewportId]);

  const groupRef = useRef<THREE.Group>(null);
  const isDraggingRef = useRef(false);
  const dragInvalidateRafRef = useRef<number | null>(null);
  const edges = useStableEdgesGeometry();
  const [hoveredAxis, setHoveredAxis] = useState<HandleKey | null>(null);
  const [activeAxis, setActiveAxis] = useState<HandleKey | null>(null);

  // Register global keyboard shortcuts (uses reference counting to prevent duplicates)
  useGizmoKeyboardShortcuts();

  useEffect(() => {
    return () => {
      if (dragInvalidateRafRef.current !== null) {
        cancelAnimationFrame(dragInvalidateRafRef.current);
        dragInvalidateRafRef.current = null;
      }
      endLiveClippingDrag(viewportId);
      edges.dispose();
    };
  }, [edges, viewportId]);

  const controls = useThree((s) => s.controls as any | undefined);
  const invalidate = useThree((s) => s.invalidate);

  const styles = useMemo(() => {
    return {
      lineColor: '#6ea8ff',
      xHandleColor: '#ff5d5d',
      yHandleColor: '#4dd06b',
      zHandleColor: '#5da7ff',
      centerColor: '#8cd3ff',
    };
  }, []);
  const AXIS_LENGTH = 11;
  const AXIS_SHAFT_RADIUS = 0.5;
  const AXIS_HEAD_RADIUS = 1.1;
  const AXIS_HEAD_HEIGHT = 2.5;
  const CENTER_SIZE = 1.5;
  const AXIS_HIT_RADIUS = 1.9;
  const AXIS_HIT_LENGTH = AXIS_LENGTH + AXIS_HEAD_HEIGHT;
  const ROTATE_RING_RADIUS = 8.5;
  const ROTATE_RING_TUBE = 0.28;
  const ROTATE_HIT_TUBE = 1.1;
  const SCALE_FACE_OFFSET = 0.54;
  const SCALE_FACE_SIZE = 2.6;
  const SCALE_FACE_HIT_SIZE = 4.6;
  const SCALE_FACE_HIT_THICKNESS = 2.4;
  const SCALE_MIN_SIZE = 0.01;
  const transformMode = gizmoToolMode;
  const dragPlaneRef = useRef(new THREE.Plane());
  const dragStartPointRef = useRef(new THREE.Vector3());
  const dragCurrentPointRef = useRef(new THREE.Vector3());
  const dragStartGroupPosRef = useRef(new THREE.Vector3());
  const activeAxisRef = useRef(new THREE.Vector3(1, 0, 0));
  const dragStartAxisTRef = useRef(0);
  const dragAxisDeltaRef = useRef(new THREE.Vector3());
  const rotateCenterWorldRef = useRef(new THREE.Vector3());
  const rotateStartVectorRef = useRef(new THREE.Vector3());
  const rotateCurrentVectorRef = useRef(new THREE.Vector3());
  const rotateAxisWorldRef = useRef(new THREE.Vector3());
  const rotateStartEulerRef = useRef(new THREE.Vector3());
  const rotateCrossRef = useRef(new THREE.Vector3());
  const activeRotateAxisKeyRef = useRef<AxisKey>('x');
  const scaleStartCenterRef = useRef(new THREE.Vector3());
  const scaleStartSizeRef = useRef(new THREE.Vector3());
  const scaleStartFacePointRef = useRef(new THREE.Vector3());
  const scaleCurrentFacePointRef = useRef(new THREE.Vector3());
  const scaleFaceNormalWorldRef = useRef(new THREE.Vector3());
  const activeScaleAxisIndexRef = useRef<0 | 1 | 2>(0);
  const scaleDeltaRef = useRef(new THREE.Vector3());

  useLayoutEffect(() => {
    if (!box) return;
    const g = groupRef.current;
    if (!g) return;
    if (isDraggingRef.current) return;
    g.position.set(box.position[0], box.position[1], box.position[2]);
    g.rotation.set(box.rotation[0], box.rotation[1], box.rotation[2]);
    g.scale.set(box.size[0], box.size[1], box.size[2]);
    g.updateMatrixWorld(true);
  }, [
    box?.position[0],
    box?.position[1],
    box?.position[2],
    box?.rotation[0],
    box?.rotation[1],
    box?.rotation[2],
    box?.size[0],
    box?.size[1],
    box?.size[2],
  ]);

  const startDragInvalidateLoop = () => {
    if (dragInvalidateRafRef.current !== null) return;
    const tick = () => {
      dragInvalidateRafRef.current = null;
      if (!isDraggingRef.current) return;
      invalidate();
      dragInvalidateRafRef.current = requestAnimationFrame(tick);
    };
    dragInvalidateRafRef.current = requestAnimationFrame(tick);
  };

  const readTransform = (): {
    position: [number, number, number];
    rotation: [number, number, number];
    size: [number, number, number];
  } | null => {
    const g = groupRef.current;
    if (!g) return null;
    return {
      position: [g.position.x, g.position.y, g.position.z],
      rotation: [g.rotation.x, g.rotation.y, g.rotation.z],
      size: [g.scale.x, g.scale.y, g.scale.z],
    };
  };

  const projectToAxis = (point: THREE.Vector3, origin: THREE.Vector3, axis: THREE.Vector3): number => {
    return dragAxisDeltaRef.current.copy(point).sub(origin).dot(axis);
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.style.cursor = activeAxis ? 'grabbing' : hoveredAxis ? 'grab' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [activeAxis, hoveredAxis]);

  const setAxisByKey = (axisKey: AxisKey) => {
    const axis = activeAxisRef.current;
    if (axisKey === 'x') {
      axis.set(1, 0, 0);
      return;
    }
    if (axisKey === 'y') {
      axis.set(0, 1, 0);
      return;
    }
    axis.set(0, 0, 1);
  };

  const getFaceAxisKey = (faceKey: FaceKey): AxisKey => {
    if (faceKey === 'px' || faceKey === 'nx') return 'x';
    if (faceKey === 'py' || faceKey === 'ny') return 'y';
    return 'z';
  };

  const getFaceLocalNormal = (faceKey: FaceKey): THREE.Vector3 => {
    if (faceKey === 'px') return new THREE.Vector3(1, 0, 0);
    if (faceKey === 'nx') return new THREE.Vector3(-1, 0, 0);
    if (faceKey === 'py') return new THREE.Vector3(0, 1, 0);
    if (faceKey === 'ny') return new THREE.Vector3(0, -1, 0);
    if (faceKey === 'pz') return new THREE.Vector3(0, 0, 1);
    return new THREE.Vector3(0, 0, -1);
  };

  const beginCustomDrag = (e: ThreeEvent<PointerEvent>, axisKey: AxisKey) => {
    if (!box?.enabled) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    setAxisByKey(axisKey);
    setActiveAxis(axisKey);
    setHoveredAxis(axisKey);
    isDraggingRef.current = true;
    dragStartGroupPosRef.current.copy(g.position);
    const cameraForward = new THREE.Vector3();
    e.camera.getWorldDirection(cameraForward);
    dragPlaneRef.current.setFromNormalAndCoplanarPoint(cameraForward, e.point);
    if (!e.ray.intersectPlane(dragPlaneRef.current, dragStartPointRef.current)) {
      dragStartPointRef.current.copy(e.point);
    }
    dragStartAxisTRef.current = projectToAxis(
      dragStartPointRef.current,
      dragStartGroupPosRef.current,
      activeAxisRef.current
    );
    const initial = readTransform();
    if (initial) {
      beginLiveClippingDrag(viewportId, initial);
      setLiveClippingDragObject(viewportId, g);
    }
    startDragInvalidateLoop();
    invalidate();
    if (controls && typeof controls === 'object' && 'enabled' in controls) {
      controls.enabled = false;
    }
    const target = e.target as HTMLElement;
    if (target?.setPointerCapture) {
      target.setPointerCapture(e.pointerId);
    }
  };

  const moveCustomDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!isDraggingRef.current) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    if (!e.ray.intersectPlane(dragPlaneRef.current, dragCurrentPointRef.current)) return;
    const t = projectToAxis(dragCurrentPointRef.current, dragStartGroupPosRef.current, activeAxisRef.current);
    const delta = t - dragStartAxisTRef.current;
    g.position.copy(dragStartGroupPosRef.current).add(dragAxisDeltaRef.current.copy(activeAxisRef.current).multiplyScalar(delta));
    g.updateMatrixWorld(true);
    const next = readTransform();
    if (next) updateLiveClippingTransform(viewportId, next);
    invalidate();
  };

  const beginRotateDrag = (e: ThreeEvent<PointerEvent>, axisKey: AxisKey) => {
    if (!box?.enabled) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    setAxisByKey(axisKey);
    setActiveAxis(axisKey);
    setHoveredAxis(axisKey);
    activeRotateAxisKeyRef.current = axisKey;
    isDraggingRef.current = true;
    rotateStartEulerRef.current.set(g.rotation.x, g.rotation.y, g.rotation.z);
    g.getWorldPosition(rotateCenterWorldRef.current);
    rotateAxisWorldRef.current.copy(activeAxisRef.current).applyQuaternion(g.quaternion).normalize();
    dragPlaneRef.current.setFromNormalAndCoplanarPoint(rotateAxisWorldRef.current, rotateCenterWorldRef.current);
    if (!e.ray.intersectPlane(dragPlaneRef.current, dragStartPointRef.current)) {
      dragStartPointRef.current.copy(e.point);
    }
    rotateStartVectorRef.current.copy(dragStartPointRef.current).sub(rotateCenterWorldRef.current);
    if (rotateStartVectorRef.current.lengthSq() < 1e-8) {
      rotateStartVectorRef.current.copy(activeAxisRef.current);
    }
    rotateStartVectorRef.current.normalize();

    const initial = readTransform();
    if (initial) {
      beginLiveClippingDrag(viewportId, initial);
      setLiveClippingDragObject(viewportId, g);
    }
    startDragInvalidateLoop();
    invalidate();
    if (controls && typeof controls === 'object' && 'enabled' in controls) {
      controls.enabled = false;
    }
    const target = e.target as HTMLElement;
    if (target?.setPointerCapture) {
      target.setPointerCapture(e.pointerId);
    }
  };

  const moveRotateDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!isDraggingRef.current) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    if (!e.ray.intersectPlane(dragPlaneRef.current, dragCurrentPointRef.current)) return;
    rotateCurrentVectorRef.current.copy(dragCurrentPointRef.current).sub(rotateCenterWorldRef.current);
    if (rotateCurrentVectorRef.current.lengthSq() < 1e-8) return;
    rotateCurrentVectorRef.current.normalize();
    const signedAngle = Math.atan2(
      rotateAxisWorldRef.current.dot(
        rotateCrossRef.current.copy(rotateStartVectorRef.current).cross(rotateCurrentVectorRef.current)
      ),
      rotateStartVectorRef.current.dot(rotateCurrentVectorRef.current)
    );

    const startEuler = rotateStartEulerRef.current;
    const axisKey = activeRotateAxisKeyRef.current;
    if (axisKey === 'x') g.rotation.set(startEuler.x + signedAngle, startEuler.y, startEuler.z);
    if (axisKey === 'y') g.rotation.set(startEuler.x, startEuler.y + signedAngle, startEuler.z);
    if (axisKey === 'z') g.rotation.set(startEuler.x, startEuler.y, startEuler.z + signedAngle);

    g.updateMatrixWorld(true);
    const next = readTransform();
    if (next) updateLiveClippingTransform(viewportId, next);
    invalidate();
  };

  const beginScaleDrag = (e: ThreeEvent<PointerEvent>, faceKey: FaceKey) => {
    if (!box?.enabled) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    const axisKey = getFaceAxisKey(faceKey);
    const localNormal = getFaceLocalNormal(faceKey);
    setActiveAxis(faceKey);
    setHoveredAxis(faceKey);
    isDraggingRef.current = true;
    scaleStartCenterRef.current.copy(g.position);
    scaleStartSizeRef.current.set(g.scale.x, g.scale.y, g.scale.z);
    activeScaleAxisIndexRef.current = axisKey === 'x' ? 0 : axisKey === 'y' ? 1 : 2;
    scaleFaceNormalWorldRef.current.copy(localNormal).applyQuaternion(g.quaternion).normalize();

    const cameraForward = new THREE.Vector3();
    e.camera.getWorldDirection(cameraForward);
    dragPlaneRef.current.setFromNormalAndCoplanarPoint(cameraForward, e.point);
    if (!e.ray.intersectPlane(dragPlaneRef.current, scaleStartFacePointRef.current)) {
      scaleStartFacePointRef.current.copy(e.point);
    }

    const initial = readTransform();
    if (initial) {
      beginLiveClippingDrag(viewportId, initial);
      setLiveClippingDragObject(viewportId, g);
    }
    startDragInvalidateLoop();
    invalidate();
    if (controls && typeof controls === 'object' && 'enabled' in controls) {
      controls.enabled = false;
    }
    const target = e.target as HTMLElement;
    if (target?.setPointerCapture) {
      target.setPointerCapture(e.pointerId);
    }
  };

  const moveScaleDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!isDraggingRef.current) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    if (!e.ray.intersectPlane(dragPlaneRef.current, scaleCurrentFacePointRef.current)) return;
    const axisIndex = activeScaleAxisIndexRef.current;
    const startSize = scaleStartSizeRef.current;
    const startSizeAxis = axisIndex === 0 ? startSize.x : axisIndex === 1 ? startSize.y : startSize.z;
    const delta = scaleDeltaRef.current
      .copy(scaleCurrentFacePointRef.current)
      .sub(scaleStartFacePointRef.current)
      .dot(scaleFaceNormalWorldRef.current);
    const nextSizeAxis = Math.max(SCALE_MIN_SIZE, startSizeAxis + delta);
    const appliedDelta = nextSizeAxis - startSizeAxis;
    g.scale.set(startSize.x, startSize.y, startSize.z);
    if (axisIndex === 0) g.scale.x = nextSizeAxis;
    if (axisIndex === 1) g.scale.y = nextSizeAxis;
    if (axisIndex === 2) g.scale.z = nextSizeAxis;
    g.position
      .copy(scaleStartCenterRef.current)
      .add(scaleDeltaRef.current.copy(scaleFaceNormalWorldRef.current).multiplyScalar(appliedDelta * 0.5));
    g.updateMatrixWorld(true);
    const next = readTransform();
    if (next) updateLiveClippingTransform(viewportId, next);
    invalidate();
  };

  const endCustomDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!isDraggingRef.current) return;
    e.stopPropagation();
    isDraggingRef.current = false;
    setActiveAxis(null);
    if (dragInvalidateRafRef.current !== null) {
      cancelAnimationFrame(dragInvalidateRafRef.current);
      dragInvalidateRafRef.current = null;
    }
    const finalTransform = readTransform();
    if (finalTransform) setTransform(viewportId, finalTransform);
    setLiveClippingDragObject(viewportId, null);
    endLiveClippingDrag(viewportId);
    invalidate();
    if (controls && typeof controls === 'object' && 'enabled' in controls) {
      controls.enabled = true;
    }
    const target = e.target as HTMLElement;
    if (target?.releasePointerCapture) {
      target.releasePointerCapture(e.pointerId);
    }
  };

  const handleAxisPointerOver = (axisKey: HandleKey) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (activeAxis && activeAxis !== axisKey) return;
    setHoveredAxis(axisKey);
  };

  const handleAxisPointerOut = (axisKey: HandleKey) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (activeAxis === axisKey) return;
    if (hoveredAxis === axisKey) setHoveredAxis(null);
  };

  const axisOpacity = (axisKey: HandleKey) => {
    if (activeAxis === axisKey) return 1;
    if (hoveredAxis === axisKey) return 0.95;
    if (activeAxis || hoveredAxis) return 0.45;
    return 0.8;
  };

  const axisScale = (axisKey: HandleKey) => {
    if (activeAxis === axisKey) return 1.12;
    if (hoveredAxis === axisKey) return 1.06;
    return 1;
  };

  if (!box?.enabled) return null;

  return (
    <group name="custom-clipping-controls">
      <group ref={groupRef} name="clipping-box">
        <lineSegments geometry={edges} frustumCulled={false} renderOrder={9999}>
          <lineBasicMaterial
            color={styles.lineColor}
            transparent
            opacity={0.95}
            depthTest={false}
            clippingPlanes={[]}
          />
        </lineSegments>
        {transformMode === 'translate' && (
          <group scale={[1 / box.size[0], 1 / box.size[1], 1 / box.size[2]]}>
            <mesh renderOrder={10000}>
              <boxGeometry args={[CENTER_SIZE, CENTER_SIZE, CENTER_SIZE]} />
              <meshBasicMaterial
                color={styles.centerColor}
                transparent
                opacity={0.9}
                depthTest={false}
                clippingPlanes={[]}
              />
            </mesh>

            <group
              onPointerDown={(e) => beginCustomDrag(e, 'x')}
              onPointerMove={moveCustomDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('x')}
            >
              <mesh
                position={[AXIS_LENGTH * 0.5, 0, 0]}
                rotation={[0, 0, -Math.PI / 2]}
                scale={axisScale('x')}
                renderOrder={10000}
              >
                <cylinderGeometry args={[AXIS_SHAFT_RADIUS, AXIS_SHAFT_RADIUS, AXIS_LENGTH, 12]} />
                <meshBasicMaterial
                  color={styles.xHandleColor}
                  transparent
                  opacity={axisOpacity('x')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                position={[AXIS_LENGTH + AXIS_HEAD_HEIGHT * 0.5, 0, 0]}
                rotation={[0, 0, -Math.PI / 2]}
                scale={axisScale('x')}
                renderOrder={10001}
              >
                <coneGeometry args={[AXIS_HEAD_RADIUS, AXIS_HEAD_HEIGHT, 16]} />
                <meshBasicMaterial
                  color={styles.xHandleColor}
                  transparent
                  opacity={axisOpacity('x')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                position={[AXIS_HIT_LENGTH * 0.5, 0, 0]}
                rotation={[0, 0, -Math.PI / 2]}
                onPointerDown={(e) => beginCustomDrag(e, 'x')}
                onPointerMove={moveCustomDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('x')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('x')}
                renderOrder={10002}
              >
                <cylinderGeometry args={[AXIS_HIT_RADIUS, AXIS_HIT_RADIUS, AXIS_HIT_LENGTH, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              onPointerDown={(e) => beginCustomDrag(e, 'y')}
              onPointerMove={moveCustomDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('y')}
            >
              <mesh position={[0, AXIS_LENGTH * 0.5, 0]} scale={axisScale('y')} renderOrder={10000}>
                <cylinderGeometry args={[AXIS_SHAFT_RADIUS, AXIS_SHAFT_RADIUS, AXIS_LENGTH, 12]} />
                <meshBasicMaterial
                  color={styles.yHandleColor}
                  transparent
                  opacity={axisOpacity('y')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh position={[0, AXIS_LENGTH + AXIS_HEAD_HEIGHT * 0.5, 0]} scale={axisScale('y')} renderOrder={10001}>
                <coneGeometry args={[AXIS_HEAD_RADIUS, AXIS_HEAD_HEIGHT, 16]} />
                <meshBasicMaterial
                  color={styles.yHandleColor}
                  transparent
                  opacity={axisOpacity('y')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                position={[0, AXIS_HIT_LENGTH * 0.5, 0]}
                onPointerDown={(e) => beginCustomDrag(e, 'y')}
                onPointerMove={moveCustomDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('y')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('y')}
                renderOrder={10002}
              >
                <cylinderGeometry args={[AXIS_HIT_RADIUS, AXIS_HIT_RADIUS, AXIS_HIT_LENGTH, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              onPointerDown={(e) => beginCustomDrag(e, 'z')}
              onPointerMove={moveCustomDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('z')}
            >
              <mesh
                position={[0, 0, AXIS_LENGTH * 0.5]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={axisScale('z')}
                renderOrder={10000}
              >
                <cylinderGeometry args={[AXIS_SHAFT_RADIUS, AXIS_SHAFT_RADIUS, AXIS_LENGTH, 12]} />
                <meshBasicMaterial
                  color={styles.zHandleColor}
                  transparent
                  opacity={axisOpacity('z')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                position={[0, 0, AXIS_LENGTH + AXIS_HEAD_HEIGHT * 0.5]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={axisScale('z')}
                renderOrder={10001}
              >
                <coneGeometry args={[AXIS_HEAD_RADIUS, AXIS_HEAD_HEIGHT, 16]} />
                <meshBasicMaterial
                  color={styles.zHandleColor}
                  transparent
                  opacity={axisOpacity('z')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                position={[0, 0, AXIS_HIT_LENGTH * 0.5]}
                rotation={[Math.PI / 2, 0, 0]}
                onPointerDown={(e) => beginCustomDrag(e, 'z')}
                onPointerMove={moveCustomDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('z')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('z')}
                renderOrder={10002}
              >
                <cylinderGeometry args={[AXIS_HIT_RADIUS, AXIS_HIT_RADIUS, AXIS_HIT_LENGTH, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>
          </group>
        )}
        {transformMode === 'rotate' && (
          <group scale={[1 / box.size[0], 1 / box.size[1], 1 / box.size[2]]}>
            <mesh renderOrder={10000}>
              <boxGeometry args={[CENTER_SIZE, CENTER_SIZE, CENTER_SIZE]} />
              <meshBasicMaterial
                color={styles.centerColor}
                transparent
                opacity={0.9}
                depthTest={false}
                clippingPlanes={[]}
              />
            </mesh>

            <group
              onPointerDown={(e) => beginRotateDrag(e, 'x')}
              onPointerMove={moveRotateDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('x')}
            >
              <mesh rotation={[0, Math.PI / 2, 0]} scale={axisScale('x')} renderOrder={10000}>
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_RING_TUBE, 24, 96]} />
                <meshBasicMaterial
                  color={styles.xHandleColor}
                  transparent
                  opacity={axisOpacity('x')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                rotation={[0, Math.PI / 2, 0]}
                onPointerDown={(e) => beginRotateDrag(e, 'x')}
                onPointerMove={moveRotateDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('x')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('x')}
                renderOrder={10002}
              >
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_HIT_TUBE, 18, 72]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              onPointerDown={(e) => beginRotateDrag(e, 'y')}
              onPointerMove={moveRotateDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('y')}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]} scale={axisScale('y')} renderOrder={10000}>
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_RING_TUBE, 24, 96]} />
                <meshBasicMaterial
                  color={styles.yHandleColor}
                  transparent
                  opacity={axisOpacity('y')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                rotation={[Math.PI / 2, 0, 0]}
                onPointerDown={(e) => beginRotateDrag(e, 'y')}
                onPointerMove={moveRotateDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('y')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('y')}
                renderOrder={10002}
              >
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_HIT_TUBE, 18, 72]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              onPointerDown={(e) => beginRotateDrag(e, 'z')}
              onPointerMove={moveRotateDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('z')}
            >
              <mesh scale={axisScale('z')} renderOrder={10000}>
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_RING_TUBE, 24, 96]} />
                <meshBasicMaterial
                  color={styles.zHandleColor}
                  transparent
                  opacity={axisOpacity('z')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                onPointerDown={(e) => beginRotateDrag(e, 'z')}
                onPointerMove={moveRotateDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('z')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('z')}
                renderOrder={10002}
              >
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_HIT_TUBE, 18, 72]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>
          </group>
        )}
        {transformMode === 'scale' && (
          <group scale={[1 / box.size[0], 1 / box.size[1], 1 / box.size[2]]}>
            <mesh renderOrder={10000}>
              <boxGeometry args={[CENTER_SIZE, CENTER_SIZE, CENTER_SIZE]} />
              <meshBasicMaterial
                color={styles.centerColor}
                transparent
                opacity={0.9}
                depthTest={false}
                clippingPlanes={[]}
              />
            </mesh>

            <group
              position={[SCALE_FACE_OFFSET, 0, 0]}
              onPointerDown={(e) => beginScaleDrag(e, 'px')}
              onPointerMove={moveScaleDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('px')}
            >
              <mesh scale={axisScale('px')} renderOrder={10000}>
                <planeGeometry args={[SCALE_FACE_SIZE, SCALE_FACE_SIZE]} />
                <meshBasicMaterial
                  color={styles.xHandleColor}
                  transparent
                  opacity={axisOpacity('px')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                onPointerDown={(e) => beginScaleDrag(e, 'px')}
                onPointerMove={moveScaleDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('px')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('px')}
                renderOrder={10002}
              >
                <boxGeometry args={[SCALE_FACE_HIT_THICKNESS, SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_SIZE]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              position={[-SCALE_FACE_OFFSET, 0, 0]}
              onPointerDown={(e) => beginScaleDrag(e, 'nx')}
              onPointerMove={moveScaleDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('nx')}
            >
              <mesh rotation={[0, Math.PI, 0]} scale={axisScale('nx')} renderOrder={10000}>
                <planeGeometry args={[SCALE_FACE_SIZE, SCALE_FACE_SIZE]} />
                <meshBasicMaterial
                  color={styles.xHandleColor}
                  transparent
                  opacity={axisOpacity('nx')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                onPointerDown={(e) => beginScaleDrag(e, 'nx')}
                onPointerMove={moveScaleDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('nx')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('nx')}
                renderOrder={10002}
              >
                <boxGeometry args={[SCALE_FACE_HIT_THICKNESS, SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_SIZE]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              position={[0, SCALE_FACE_OFFSET, 0]}
              onPointerDown={(e) => beginScaleDrag(e, 'py')}
              onPointerMove={moveScaleDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('py')}
            >
              <mesh rotation={[-Math.PI / 2, 0, 0]} scale={axisScale('py')} renderOrder={10000}>
                <planeGeometry args={[SCALE_FACE_SIZE, SCALE_FACE_SIZE]} />
                <meshBasicMaterial
                  color={styles.yHandleColor}
                  transparent
                  opacity={axisOpacity('py')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                onPointerDown={(e) => beginScaleDrag(e, 'py')}
                onPointerMove={moveScaleDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('py')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('py')}
                renderOrder={10002}
              >
                <boxGeometry args={[SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_THICKNESS, SCALE_FACE_HIT_SIZE]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              position={[0, -SCALE_FACE_OFFSET, 0]}
              onPointerDown={(e) => beginScaleDrag(e, 'ny')}
              onPointerMove={moveScaleDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('ny')}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]} scale={axisScale('ny')} renderOrder={10000}>
                <planeGeometry args={[SCALE_FACE_SIZE, SCALE_FACE_SIZE]} />
                <meshBasicMaterial
                  color={styles.yHandleColor}
                  transparent
                  opacity={axisOpacity('ny')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                onPointerDown={(e) => beginScaleDrag(e, 'ny')}
                onPointerMove={moveScaleDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('ny')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('ny')}
                renderOrder={10002}
              >
                <boxGeometry args={[SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_THICKNESS, SCALE_FACE_HIT_SIZE]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              position={[0, 0, SCALE_FACE_OFFSET]}
              onPointerDown={(e) => beginScaleDrag(e, 'pz')}
              onPointerMove={moveScaleDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('pz')}
            >
              <mesh scale={axisScale('pz')} renderOrder={10000}>
                <planeGeometry args={[SCALE_FACE_SIZE, SCALE_FACE_SIZE]} />
                <meshBasicMaterial
                  color={styles.zHandleColor}
                  transparent
                  opacity={axisOpacity('pz')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                onPointerDown={(e) => beginScaleDrag(e, 'pz')}
                onPointerMove={moveScaleDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('pz')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('pz')}
                renderOrder={10002}
              >
                <boxGeometry args={[SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_THICKNESS]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              position={[0, 0, -SCALE_FACE_OFFSET]}
              onPointerDown={(e) => beginScaleDrag(e, 'nz')}
              onPointerMove={moveScaleDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('nz')}
            >
              <mesh rotation={[0, Math.PI, 0]} scale={axisScale('nz')} renderOrder={10000}>
                <planeGeometry args={[SCALE_FACE_SIZE, SCALE_FACE_SIZE]} />
                <meshBasicMaterial
                  color={styles.zHandleColor}
                  transparent
                  opacity={axisOpacity('nz')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                onPointerDown={(e) => beginScaleDrag(e, 'nz')}
                onPointerMove={moveScaleDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('nz')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('nz')}
                renderOrder={10002}
              >
                <boxGeometry args={[SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_THICKNESS]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>
          </group>
        )}
      </group>
    </group>
  );
}


