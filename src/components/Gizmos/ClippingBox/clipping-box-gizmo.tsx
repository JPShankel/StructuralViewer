import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { useThree } from '@react-three/fiber';

import { useClippingBoxStore } from '@/stores/clipping-box-store';
import {
  beginLiveClippingDrag,
  endLiveClippingDrag,
  setLiveClippingDragObject,
  updateLiveClippingTransform,
} from './clipping-live-transform';
import {
  SetClippingTransformCommand,
  type ClippingTransformSnapshot,
  dispatchClippingCommand,
} from './clipping-commands';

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
  type TransformHandleKey = 'tx' | 'ty' | 'tz' | 'rx' | 'ry' | 'rz';
  type HandleKey = TransformHandleKey | FaceKey;
  type EulerTuple = [number, number, number];

  const initViewportBox = useClippingBoxStore((s) => s.initViewportBox);
  const setTransform = useClippingBoxStore((s) => s.setTransform);
  const setGizmoDragging = useClippingBoxStore((s) => s.setGizmoDragging);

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
  // Scale mode uses explicit face arming: click face first, then drag the dedicated handle.
  const [armedScaleFace, setArmedScaleFace] = useState<FaceKey | null>(null);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    return () => {
      if (dragInvalidateRafRef.current !== null) {
        cancelAnimationFrame(dragInvalidateRafRef.current);
        dragInvalidateRafRef.current = null;
      }
      // Ensure controls are re-enabled if this gizmo unmounts mid-drag.
      setGizmoDragging(viewportId, false);
      dragStartTransformRef.current = null;
      endLiveClippingDrag(viewportId);
      edges.dispose();
    };
  }, [edges, setGizmoDragging, viewportId]);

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
  const SCALE_FACE_OFFSET = 0.5;
  const SCALE_FACE_SIZE = 0.98;
  const SCALE_FACE_HIT_SIZE = 1.08;
  const SCALE_FACE_HIT_THICKNESS = 0.06;
  const SCALE_HIGHLIGHT_COLOR = '#5da7ff';
  const SCALE_DRAG_SHAFT_RADIUS = AXIS_SHAFT_RADIUS;
  const SCALE_DRAG_SHAFT_LENGTH = AXIS_LENGTH;
  const SCALE_DRAG_HEAD_RADIUS = AXIS_HEAD_RADIUS;
  const SCALE_DRAG_HEAD_LENGTH = AXIS_HEAD_HEIGHT;
  const SCALE_DRAG_HIT_RADIUS = AXIS_HIT_RADIUS;
  const SCALE_DRAG_HIT_LENGTH = AXIS_HIT_LENGTH;
  const SCALE_SELECTED_FACE_OPACITY = 0.2;
  const SCALE_MIN_SIZE = 0.01;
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
  // Snapshot captured at drag start; used as command "before" state on commit.
  const dragStartTransformRef = useRef<ClippingTransformSnapshot | null>(null);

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

  useEffect(() => {
    if (!box?.enabled) {
      setArmedScaleFace(null);
    }
  }, [box?.enabled]);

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

  const beginCustomDrag = (
    e: ThreeEvent<PointerEvent>,
    axisKey: AxisKey,
    highlightKey: TransformHandleKey
  ) => {
    if (!box?.enabled) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    setAxisByKey(axisKey);
    setActiveAxis(highlightKey);
    setHoveredAxis(highlightKey);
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
      // Begin live preview and keep pre-drag snapshot for undoable commit.
      dragStartTransformRef.current = initial;
      beginLiveClippingDrag(viewportId, initial);
      setLiveClippingDragObject(viewportId, g);
    }
    startDragInvalidateLoop();
    invalidate();
    setGizmoDragging(viewportId, true);
    (e.target as { setPointerCapture?: (pointerId: number) => void })?.setPointerCapture?.(e.pointerId);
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

  const beginRotateDrag = (
    e: ThreeEvent<PointerEvent>,
    axisKey: AxisKey,
    highlightKey: TransformHandleKey
  ) => {
    if (!box?.enabled) return;
    e.stopPropagation();
    const g = groupRef.current;
    if (!g) return;
    setAxisByKey(axisKey);
    setActiveAxis(highlightKey);
    setHoveredAxis(highlightKey);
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
      // Begin live preview and keep pre-drag snapshot for undoable commit.
      dragStartTransformRef.current = initial;
      beginLiveClippingDrag(viewportId, initial);
      setLiveClippingDragObject(viewportId, g);
    }
    startDragInvalidateLoop();
    invalidate();
    setGizmoDragging(viewportId, true);
    (e.target as { setPointerCapture?: (pointerId: number) => void })?.setPointerCapture?.(e.pointerId);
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
    setArmedScaleFace(faceKey);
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
      // Begin live preview and keep pre-drag snapshot for undoable commit.
      dragStartTransformRef.current = initial;
      beginLiveClippingDrag(viewportId, initial);
      setLiveClippingDragObject(viewportId, g);
    }
    startDragInvalidateLoop();
    invalidate();
    setGizmoDragging(viewportId, true);
    (e.target as { setPointerCapture?: (pointerId: number) => void })?.setPointerCapture?.(e.pointerId);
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
    const beforeTransform = dragStartTransformRef.current;
    if (beforeTransform && finalTransform) {
      // Commit final transform through command bus so drag result is undoable.
      dispatchClippingCommand(
        new SetClippingTransformCommand(viewportId, beforeTransform, finalTransform, setTransform)
      );
    } else if (finalTransform) {
      setTransform(viewportId, finalTransform);
    }
    dragStartTransformRef.current = null;
    setLiveClippingDragObject(viewportId, null);
    endLiveClippingDrag(viewportId);
    setGizmoDragging(viewportId, false);
    invalidate();
    (e.target as { releasePointerCapture?: (pointerId: number) => void })?.releasePointerCapture?.(e.pointerId);
  };

  const selectScaleFace = (e: ThreeEvent<PointerEvent>, faceKey: FaceKey) => {
    if (!box?.enabled || isDraggingRef.current) return;
    if (isTransformHandle(activeAxis) || isTransformHandle(hoveredAxis)) return;
    e.stopPropagation();
    setArmedScaleFace(faceKey);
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

  const isTransformHandle = (axisKey: HandleKey | null): axisKey is TransformHandleKey => {
    return (
      axisKey === 'tx' ||
      axisKey === 'ty' ||
      axisKey === 'tz' ||
      axisKey === 'rx' ||
      axisKey === 'ry' ||
      axisKey === 'rz'
    );
  };
  const isScaleHandle = (axisKey: HandleKey | null): axisKey is FaceKey => {
    return (
      axisKey === 'px' ||
      axisKey === 'nx' ||
      axisKey === 'py' ||
      axisKey === 'ny' ||
      axisKey === 'pz' ||
      axisKey === 'nz'
    );
  };
  const isScaleDragActive = isScaleHandle(activeAxis);

  const axisOpacity = (axisKey: HandleKey) => {
    const isFaceHandle =
      axisKey === 'px' ||
      axisKey === 'nx' ||
      axisKey === 'py' ||
      axisKey === 'ny' ||
      axisKey === 'pz' ||
      axisKey === 'nz';
    if (isFaceHandle) {
      return axisKey === armedScaleFace ? SCALE_SELECTED_FACE_OPACITY : 0;
    }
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

  const scaleFaceConfigs: Array<{
    key: FaceKey;
    position: [number, number, number];
    hitArgs: [number, number, number];
    dragRotation: EulerTuple;
    color: string;
  }> = [
    {
      key: 'px',
      position: [SCALE_FACE_OFFSET, 0, 0],
      hitArgs: [SCALE_FACE_HIT_THICKNESS, SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_SIZE],
      dragRotation: [0, 0, -Math.PI / 2],
      color: styles.xHandleColor,
    },
    {
      key: 'nx',
      position: [-SCALE_FACE_OFFSET, 0, 0],
      hitArgs: [SCALE_FACE_HIT_THICKNESS, SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_SIZE],
      dragRotation: [0, 0, Math.PI / 2],
      color: styles.xHandleColor,
    },
    {
      key: 'py',
      position: [0, SCALE_FACE_OFFSET, 0],
      hitArgs: [SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_THICKNESS, SCALE_FACE_HIT_SIZE],
      dragRotation: [0, 0, 0],
      color: styles.yHandleColor,
    },
    {
      key: 'ny',
      position: [0, -SCALE_FACE_OFFSET, 0],
      hitArgs: [SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_THICKNESS, SCALE_FACE_HIT_SIZE],
      dragRotation: [0, 0, Math.PI],
      color: styles.yHandleColor,
    },
    {
      key: 'pz',
      position: [0, 0, SCALE_FACE_OFFSET],
      hitArgs: [SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_THICKNESS],
      dragRotation: [Math.PI / 2, 0, 0],
      color: styles.zHandleColor,
    },
    {
      key: 'nz',
      position: [0, 0, -SCALE_FACE_OFFSET],
      hitArgs: [SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_SIZE, SCALE_FACE_HIT_THICKNESS],
      dragRotation: [-Math.PI / 2, 0, 0],
      color: styles.zHandleColor,
    },
  ];
  const armedScaleConfig = scaleFaceConfigs.find((cfg) => cfg.key === armedScaleFace) ?? null;
  const getFaceHighlightRotation = (faceKey: FaceKey): EulerTuple => {
    if (faceKey === 'px') return [0, Math.PI / 2, 0];
    if (faceKey === 'nx') return [0, -Math.PI / 2, 0];
    if (faceKey === 'py') return [-Math.PI / 2, 0, 0];
    if (faceKey === 'ny') return [Math.PI / 2, 0, 0];
    if (faceKey === 'pz') return [0, 0, 0];
    return [0, Math.PI, 0];
  };
  const disabledRaycast: THREE.Mesh['raycast'] = () => {};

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
        {!isScaleDragActive && (
          <>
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
            onPointerDown={(e) => beginCustomDrag(e, 'x', 'tx')}
            onPointerMove={moveCustomDrag}
            onPointerUp={endCustomDrag}
            onPointerCancel={endCustomDrag}
            onPointerOut={endCustomDrag}
            onPointerOver={handleAxisPointerOver('tx')}
          >
            <mesh
              position={[AXIS_LENGTH * 0.5, 0, 0]}
              rotation={[0, 0, -Math.PI / 2]}
              scale={axisScale('tx')}
              renderOrder={10000}
            >
              <cylinderGeometry args={[AXIS_SHAFT_RADIUS, AXIS_SHAFT_RADIUS, AXIS_LENGTH, 12]} />
              <meshBasicMaterial
                color={styles.xHandleColor}
                transparent
                opacity={axisOpacity('tx')}
                depthTest={false}
                clippingPlanes={[]}
              />
            </mesh>
            <mesh
              position={[AXIS_LENGTH + AXIS_HEAD_HEIGHT * 0.5, 0, 0]}
              rotation={[0, 0, -Math.PI / 2]}
              scale={axisScale('tx')}
              renderOrder={10001}
            >
              <coneGeometry args={[AXIS_HEAD_RADIUS, AXIS_HEAD_HEIGHT, 16]} />
              <meshBasicMaterial
                color={styles.xHandleColor}
                transparent
                opacity={axisOpacity('tx')}
                depthTest={false}
                clippingPlanes={[]}
              />
            </mesh>
            <mesh
              position={[AXIS_HIT_LENGTH * 0.5, 0, 0]}
              rotation={[0, 0, -Math.PI / 2]}
              onPointerDown={(e) => beginCustomDrag(e, 'x', 'tx')}
              onPointerMove={moveCustomDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={(e) => {
                handleAxisPointerOut('tx')(e);
                endCustomDrag(e);
              }}
              onPointerOver={handleAxisPointerOver('tx')}
              renderOrder={10002}
            >
              <cylinderGeometry args={[AXIS_HIT_RADIUS, AXIS_HIT_RADIUS, AXIS_HIT_LENGTH, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
            </mesh>
          </group>

          <group
            onPointerDown={(e) => beginCustomDrag(e, 'y', 'ty')}
            onPointerMove={moveCustomDrag}
            onPointerUp={endCustomDrag}
            onPointerCancel={endCustomDrag}
            onPointerOut={endCustomDrag}
            onPointerOver={handleAxisPointerOver('ty')}
          >
            <mesh position={[0, AXIS_LENGTH * 0.5, 0]} scale={axisScale('ty')} renderOrder={10000}>
              <cylinderGeometry args={[AXIS_SHAFT_RADIUS, AXIS_SHAFT_RADIUS, AXIS_LENGTH, 12]} />
              <meshBasicMaterial
                color={styles.yHandleColor}
                transparent
                opacity={axisOpacity('ty')}
                depthTest={false}
                clippingPlanes={[]}
              />
            </mesh>
            <mesh position={[0, AXIS_LENGTH + AXIS_HEAD_HEIGHT * 0.5, 0]} scale={axisScale('ty')} renderOrder={10001}>
              <coneGeometry args={[AXIS_HEAD_RADIUS, AXIS_HEAD_HEIGHT, 16]} />
              <meshBasicMaterial
                color={styles.yHandleColor}
                transparent
                opacity={axisOpacity('ty')}
                depthTest={false}
                clippingPlanes={[]}
              />
            </mesh>
            <mesh
              position={[0, AXIS_HIT_LENGTH * 0.5, 0]}
              onPointerDown={(e) => beginCustomDrag(e, 'y', 'ty')}
              onPointerMove={moveCustomDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={(e) => {
                handleAxisPointerOut('ty')(e);
                endCustomDrag(e);
              }}
              onPointerOver={handleAxisPointerOver('ty')}
              renderOrder={10002}
            >
              <cylinderGeometry args={[AXIS_HIT_RADIUS, AXIS_HIT_RADIUS, AXIS_HIT_LENGTH, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
            </mesh>
          </group>

          <group
            onPointerDown={(e) => beginCustomDrag(e, 'z', 'tz')}
            onPointerMove={moveCustomDrag}
            onPointerUp={endCustomDrag}
            onPointerCancel={endCustomDrag}
            onPointerOut={endCustomDrag}
            onPointerOver={handleAxisPointerOver('tz')}
          >
            <mesh
              position={[0, 0, AXIS_LENGTH * 0.5]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={axisScale('tz')}
              renderOrder={10000}
            >
              <cylinderGeometry args={[AXIS_SHAFT_RADIUS, AXIS_SHAFT_RADIUS, AXIS_LENGTH, 12]} />
              <meshBasicMaterial
                color={styles.zHandleColor}
                transparent
                opacity={axisOpacity('tz')}
                depthTest={false}
                clippingPlanes={[]}
              />
            </mesh>
            <mesh
              position={[0, 0, AXIS_LENGTH + AXIS_HEAD_HEIGHT * 0.5]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={axisScale('tz')}
              renderOrder={10001}
            >
              <coneGeometry args={[AXIS_HEAD_RADIUS, AXIS_HEAD_HEIGHT, 16]} />
              <meshBasicMaterial
                color={styles.zHandleColor}
                transparent
                opacity={axisOpacity('tz')}
                depthTest={false}
                clippingPlanes={[]}
              />
            </mesh>
            <mesh
              position={[0, 0, AXIS_HIT_LENGTH * 0.5]}
              rotation={[Math.PI / 2, 0, 0]}
              onPointerDown={(e) => beginCustomDrag(e, 'z', 'tz')}
              onPointerMove={moveCustomDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={(e) => {
                handleAxisPointerOut('tz')(e);
                endCustomDrag(e);
              }}
              onPointerOver={handleAxisPointerOver('tz')}
              renderOrder={10002}
            >
              <cylinderGeometry args={[AXIS_HIT_RADIUS, AXIS_HIT_RADIUS, AXIS_HIT_LENGTH, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
            </mesh>
          </group>
            </group>
            <group scale={[1 / box.size[0], 1 / box.size[1], 1 / box.size[2]]}>
            <group
              onPointerDown={(e) => beginRotateDrag(e, 'x', 'rx')}
              onPointerMove={moveRotateDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('rx')}
            >
              <mesh rotation={[0, Math.PI / 2, 0]} scale={axisScale('rx')} renderOrder={10000}>
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_RING_TUBE, 24, 96]} />
                <meshBasicMaterial
                  color={styles.xHandleColor}
                  transparent
                  opacity={axisOpacity('rx')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                rotation={[0, Math.PI / 2, 0]}
                onPointerDown={(e) => beginRotateDrag(e, 'x', 'rx')}
                onPointerMove={moveRotateDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('rx')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('rx')}
                renderOrder={10002}
              >
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_HIT_TUBE, 18, 72]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              onPointerDown={(e) => beginRotateDrag(e, 'y', 'ry')}
              onPointerMove={moveRotateDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('ry')}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]} scale={axisScale('ry')} renderOrder={10000}>
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_RING_TUBE, 24, 96]} />
                <meshBasicMaterial
                  color={styles.yHandleColor}
                  transparent
                  opacity={axisOpacity('ry')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                rotation={[Math.PI / 2, 0, 0]}
                onPointerDown={(e) => beginRotateDrag(e, 'y', 'ry')}
                onPointerMove={moveRotateDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('ry')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('ry')}
                renderOrder={10002}
              >
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_HIT_TUBE, 18, 72]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>

            <group
              onPointerDown={(e) => beginRotateDrag(e, 'z', 'rz')}
              onPointerMove={moveRotateDrag}
              onPointerUp={endCustomDrag}
              onPointerCancel={endCustomDrag}
              onPointerOut={endCustomDrag}
              onPointerOver={handleAxisPointerOver('rz')}
            >
              <mesh scale={axisScale('rz')} renderOrder={10000}>
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_RING_TUBE, 24, 96]} />
                <meshBasicMaterial
                  color={styles.zHandleColor}
                  transparent
                  opacity={axisOpacity('rz')}
                  depthTest={false}
                  clippingPlanes={[]}
                />
              </mesh>
              <mesh
                onPointerDown={(e) => beginRotateDrag(e, 'z', 'rz')}
                onPointerMove={moveRotateDrag}
                onPointerUp={endCustomDrag}
                onPointerCancel={endCustomDrag}
                onPointerOut={(e) => {
                  handleAxisPointerOut('rz')(e);
                  endCustomDrag(e);
                }}
                onPointerOver={handleAxisPointerOver('rz')}
                renderOrder={10002}
              >
                <torusGeometry args={[ROTATE_RING_RADIUS, ROTATE_HIT_TUBE, 18, 72]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
              </mesh>
            </group>
            </group>
          </>
        )}
        <group>
            {scaleFaceConfigs.map((cfg) => (
              <group
                key={cfg.key}
                position={cfg.position}
                onPointerDown={(e) => selectScaleFace(e, cfg.key)}
              >
                <mesh
                  onPointerDown={(e) => selectScaleFace(e, cfg.key)}
                  renderOrder={10002}
                >
                  <boxGeometry args={cfg.hitArgs} />
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
                </mesh>
              </group>
            ))}

            {armedScaleConfig && (
              <>
                <mesh
                  position={armedScaleConfig.position}
                  rotation={getFaceHighlightRotation(armedScaleConfig.key)}
                  raycast={disabledRaycast}
                  renderOrder={10001}
                >
                  <planeGeometry args={[SCALE_FACE_SIZE, SCALE_FACE_SIZE]} />
                  <meshBasicMaterial
                    color={SCALE_HIGHLIGHT_COLOR}
                    transparent
                    opacity={SCALE_SELECTED_FACE_OPACITY}
                    depthTest={false}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                    clippingPlanes={[]}
                  />
                </mesh>
                <group position={armedScaleConfig.position}>
                  <group scale={[1 / box.size[0], 1 / box.size[1], 1 / box.size[2]]}>
                    <group
                      rotation={armedScaleConfig.dragRotation}
                      onPointerOver={handleAxisPointerOver(armedScaleConfig.key)}
                      onPointerOut={handleAxisPointerOut(armedScaleConfig.key)}
                    >
                      <mesh position={[0, SCALE_DRAG_SHAFT_LENGTH * 0.5, 0]} renderOrder={10003}>
                        <cylinderGeometry args={[SCALE_DRAG_SHAFT_RADIUS, SCALE_DRAG_SHAFT_RADIUS, SCALE_DRAG_SHAFT_LENGTH, 12]} />
                        <meshBasicMaterial color={armedScaleConfig.color} transparent opacity={0.95} depthTest={false} clippingPlanes={[]} />
                      </mesh>
                      <mesh position={[0, SCALE_DRAG_SHAFT_LENGTH + SCALE_DRAG_HEAD_LENGTH * 0.5, 0]} renderOrder={10004}>
                        <coneGeometry args={[SCALE_DRAG_HEAD_RADIUS, SCALE_DRAG_HEAD_LENGTH, 14]} />
                        <meshBasicMaterial color={armedScaleConfig.color} transparent opacity={1} depthTest={false} clippingPlanes={[]} />
                      </mesh>
                      <mesh
                        position={[0, SCALE_DRAG_HIT_LENGTH * 0.5, 0]}
                        onPointerDown={(e) => beginScaleDrag(e, armedScaleConfig.key)}
                        onPointerMove={moveScaleDrag}
                        onPointerUp={endCustomDrag}
                        onPointerCancel={endCustomDrag}
                        onPointerOut={(e) => {
                          handleAxisPointerOut(armedScaleConfig.key)(e);
                          endCustomDrag(e);
                        }}
                        onPointerOver={handleAxisPointerOver(armedScaleConfig.key)}
                        renderOrder={10005}
                      >
                        <cylinderGeometry args={[SCALE_DRAG_HIT_RADIUS, SCALE_DRAG_HIT_RADIUS, SCALE_DRAG_HIT_LENGTH, 12]} />
                        <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} clippingPlanes={[]} />
                      </mesh>
                    </group>
                  </group>
                </group>
              </>
            )}
          </group>
      </group>
    </group>
  );
}


