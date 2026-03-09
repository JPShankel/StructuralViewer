import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Camera } from 'three';
import type { ViewportOrbitControlsLike } from '@/stores/viewport-runtime-store';

interface ViewCubeOverlayProps {
  camera: Camera | null;
  controls: ViewportOrbitControlsLike | null;
}

type FaceId = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';

const VIEW_CUBE_SIZE = 96;
const AXIS_LENGTH = 1.15;
const AXIS_LABEL_OFFSET = AXIS_LENGTH + 0.14;
const AXIS_HANDLE_SCALE = 1.1;
const AXIS_HANDLE_HOVER_SCALE = 1.25;
const AXIS_SPHERE_SCALE = 1;
const AXIS_SPHERE_HOVER_SCALE = 1.15;
const AXIS_SPHERE_OPACITY = 0.5;
const AXIS_SPHERE_HOVER_OPACITY = 0.85;
const ANIMATION_DURATION_MS = 350;

const FACE_NORMALS: Record<FaceId, THREE.Vector3> = {
  front: new THREE.Vector3(0, 1, 0),
  back: new THREE.Vector3(0, -1, 0),
  left: new THREE.Vector3(-1, 0, 0),
  right: new THREE.Vector3(1, 0, 0),
  top: new THREE.Vector3(0, 0, 1),
  bottom: new THREE.Vector3(0, 0, -1),
};

const FACE_DIRECTIONS: Record<FaceId, THREE.Vector3> = {
  front: FACE_NORMALS.front.clone(),
  back: FACE_NORMALS.back.clone(),
  left: FACE_NORMALS.left.clone(),
  right: FACE_NORMALS.right.clone(),
  top: FACE_NORMALS.top.clone(),
  bottom: FACE_NORMALS.bottom.clone(),
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getTargetUpVector(faceId: FaceId): THREE.Vector3 {
  if (faceId === 'top') return new THREE.Vector3(0, 1, 0);
  if (faceId === 'bottom') return new THREE.Vector3(0, -1, 0);
  return new THREE.Vector3(0, 0, 1);
}

function createAxesGroup(): { group: THREE.Group; geometry: THREE.BufferGeometry; material: THREE.LineBasicMaterial } {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, AXIS_LENGTH, 0, 0,
    0, 0, 0, 0, AXIS_LENGTH, 0,
    0, 0, 0, 0, 0, AXIS_LENGTH,
  ], 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute([
    1, 0, 0, 1, 0.6, 0,
    0, 1, 0, 0.6, 1, 0,
    0, 0, 1, 0, 0.6, 1,
  ], 3));
  const material = new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false });
  const group = new THREE.Group();
  group.add(new THREE.LineSegments(geometry, material));
  return { group, geometry, material };
}

function createAxisHandleSprite(text: 'X' | 'Y' | 'Z', colorHex: string, faceId: FaceId): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const center = 48;
    const radius = 34;
    ctx.clearRect(0, 0, 96, 96);
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fillStyle = colorHex;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(11, 16, 28, 0.9)';
    ctx.stroke();
    ctx.font = '700 42px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(8, 10, 18, 0.55)';
    ctx.strokeText(text, center, center + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, center, center + 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.25,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(AXIS_HANDLE_SCALE, AXIS_HANDLE_SCALE, 1);
  sprite.userData.faceId = faceId;
  sprite.userData.isAxisHandle = true;
  return sprite;
}

function createAxisSphereHandle(colorHex: number, faceId: FaceId): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(0.2, 24, 24);
  const material = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: AXIS_SPHERE_OPACITY,
    toneMapped: false,
    depthTest: true,
    depthWrite: false,
  });
  const sphere = new THREE.Mesh(geometry, material);
  sphere.scale.set(AXIS_SPHERE_SCALE, AXIS_SPHERE_SCALE, AXIS_SPHERE_SCALE);
  sphere.userData.faceId = faceId;
  sphere.userData.isAxisSphere = true;
  return sphere;
}

export function ViewCubeOverlay({ camera, controls }: ViewCubeOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !camera || !controls) return;

    const canvas = document.createElement('canvas');
    canvas.width = VIEW_CUBE_SIZE;
    canvas.height = VIEW_CUBE_SIZE;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(VIEW_CUBE_SIZE, VIEW_CUBE_SIZE, false);
    renderer.setClearColor(0x000000, 0);

    const overlayScene = new THREE.Scene();
    const overlayCamera = new THREE.OrthographicCamera(-1.8, 1.8, 1.8, -1.8, 0.1, 10);
    overlayCamera.position.set(0, 0, 5);

    const root = new THREE.Group();
    const axes = createAxesGroup();
    const axisHandles = [
      createAxisHandleSprite('X', '#de4a4a', 'right'),
      createAxisHandleSprite('Y', '#4bbf6f', 'front'),
      createAxisHandleSprite('Z', '#3e7bff', 'top'),
    ];
    const axisSpheres = [
      createAxisSphereHandle(0xde4a4a, 'left'),
      createAxisSphereHandle(0x4bbf6f, 'back'),
      createAxisSphereHandle(0x3e7bff, 'bottom'),
    ];
    axisHandles[0].position.set(AXIS_LABEL_OFFSET, 0, 0);
    axisHandles[1].position.set(0, AXIS_LABEL_OFFSET, 0);
    axisHandles[2].position.set(0, 0, AXIS_LABEL_OFFSET);
    axisSpheres[0].position.set(-AXIS_LABEL_OFFSET, 0, 0);
    axisSpheres[1].position.set(0, -AXIS_LABEL_OFFSET, 0);
    axisSpheres[2].position.set(0, 0, -AXIS_LABEL_OFFSET);
    axisHandles.forEach((handle) => axes.group.add(handle));
    axisSpheres.forEach((sphere) => axes.group.add(sphere));
    root.add(axes.group);
    overlayScene.add(root);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const clickableObjects: THREE.Object3D[] = [...axisHandles, ...axisSpheres];
    let hoveredFace: FaceId | null = null;
    let rotateRaf: number | null = null;
    let animRaf: number | null = null;
    let hasSynced = false;
    const currentQ = new THREE.Quaternion();
    const lastQ = new THREE.Quaternion();

    const render = () => renderer.render(overlayScene, overlayCamera);

    const syncRotation = () => {
      camera.getWorldQuaternion(currentQ);
      if (!hasSynced || !currentQ.equals(lastQ)) {
        hasSynced = true;
        lastQ.copy(currentQ);
        root.quaternion.copy(currentQ).invert();
        render();
      }
    };

    const rotationLoop = () => {
      syncRotation();
      rotateRaf = requestAnimationFrame(rotationLoop);
    };

    const setHoveredFace = (faceId: FaceId | null) => {
      if (hoveredFace === faceId) return;
      hoveredFace = faceId;
      for (const handle of axisHandles) {
        const handleFace = handle.userData.faceId as FaceId;
        const scale = faceId === handleFace ? AXIS_HANDLE_HOVER_SCALE : AXIS_HANDLE_SCALE;
        handle.scale.set(scale, scale, 1);
      }
      for (const sphere of axisSpheres) {
        const sphereFace = sphere.userData.faceId as FaceId;
        const sphereMaterial = sphere.material as THREE.MeshBasicMaterial;
        const isHovered = faceId === sphereFace;
        const scale = isHovered ? AXIS_SPHERE_HOVER_SCALE : AXIS_SPHERE_SCALE;
        sphere.scale.set(scale, scale, scale);
        sphereMaterial.opacity = isHovered ? AXIS_SPHERE_HOVER_OPACITY : AXIS_SPHERE_OPACITY;
      }
      render();
    };

    const getFaceAtPoint = (x: number, y: number): FaceId | null => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((x - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((y - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, overlayCamera);
      const hit = raycaster.intersectObjects(clickableObjects, false)[0];
      return (hit?.object.userData.faceId as FaceId | undefined) ?? null;
    };

    const animateToFace = (faceId: FaceId) => {
      if (animRaf != null) cancelAnimationFrame(animRaf);
      const startPos = camera.position.clone();
      const startQ = camera.quaternion.clone();
      const startUp = camera.up.clone();
      const target = controls.target.clone();
      const endPos = target.clone().add(FACE_DIRECTIONS[faceId].clone().multiplyScalar(Math.max(camera.position.distanceTo(target), 0.001)));
      const endUp = getTargetUpVector(faceId);
      const tempCamera = new THREE.PerspectiveCamera();
      tempCamera.position.copy(endPos);
      tempCamera.up.copy(endUp);
      tempCamera.lookAt(target);
      const endQ = tempCamera.quaternion.clone();
      const startTs = performance.now();

      const step = () => {
        const t = Math.min(1, (performance.now() - startTs) / ANIMATION_DURATION_MS);
        const e = easeInOutCubic(t);
        camera.position.lerpVectors(startPos, endPos, e);
        camera.quaternion.slerpQuaternions(startQ, endQ, e);
        camera.up.copy(startUp).lerp(endUp, e).normalize();
        controls.update();
        if (t < 1) {
          animRaf = requestAnimationFrame(step);
        } else {
          camera.position.copy(endPos);
          camera.up.copy(endUp);
          camera.lookAt(target);
          controls.update();
          syncRotation();
          animRaf = null;
        }
      };
      animRaf = requestAnimationFrame(step);
    };

    const onMove = (e: MouseEvent) => {
      const faceId = getFaceAtPoint(e.clientX, e.clientY);
      canvas.style.cursor = faceId ? 'pointer' : 'default';
      setHoveredFace(faceId);
    };
    const onLeave = () => {
      canvas.style.cursor = 'default';
      setHoveredFace(null);
    };
    const onClick = (e: MouseEvent) => {
      const faceId = getFaceAtPoint(e.clientX, e.clientY);
      if (faceId) animateToFace(faceId);
    };

    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);
    canvas.addEventListener('click', onClick);
    rotateRaf = requestAnimationFrame(rotationLoop);

    return () => {
      if (rotateRaf != null) cancelAnimationFrame(rotateRaf);
      if (animRaf != null) cancelAnimationFrame(animRaf);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
      canvas.removeEventListener('click', onClick);
      if (container.contains(canvas)) container.removeChild(canvas);
      axes.geometry.dispose();
      axes.material.dispose();
      axisHandles.forEach((handle) => {
        const mat = handle.material as THREE.SpriteMaterial;
        mat.map?.dispose();
        mat.dispose();
      });
      axisSpheres.forEach((sphere) => {
        sphere.geometry.dispose();
        (sphere.material as THREE.MeshBasicMaterial).dispose();
      });
      renderer.dispose();
      renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [camera, controls]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        top: 42,
        right: 10,
        width: VIEW_CUBE_SIZE,
        height: VIEW_CUBE_SIZE,
        zIndex: 10,
        pointerEvents: 'auto',
        borderRadius: 8,
        background: 'rgba(11, 16, 28, 0.18)',
        backdropFilter: 'blur(1.5px)',
      }}
    />
  );
}
