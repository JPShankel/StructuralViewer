import { useRef, useEffect } from 'react';
import { useThree } from '@react-three/fiber';

import { useOrbitDragStore } from '@/stores/orbit-drag-store';

export default function OrbitIsDraggingState() {
  const { setOrbitIsDragging, orbitIsDragging } = useOrbitDragStore();

  const connected = useThree((s) => s.events.connected);

  const isPointerDownRef = useRef<boolean>(false);
  const lastEmittedDraggingRef = useRef<boolean>(orbitIsDragging);

  useEffect(() => {
    lastEmittedDraggingRef.current = orbitIsDragging;
  }, [orbitIsDragging]);

  useEffect(() => {
    const emitOrbitDraggingIfChanged = (nextDragging: boolean) => {
      if (lastEmittedDraggingRef.current === nextDragging) return;
      lastEmittedDraggingRef.current = nextDragging;
      setOrbitIsDragging(nextDragging);
    };

    const handlePointerDown = () => {
      isPointerDownRef.current = true;
    };

    const handlePointerMove = () => {
      if (isPointerDownRef.current) {
        emitOrbitDraggingIfChanged(true);
      } else {
        emitOrbitDraggingIfChanged(false);
      }
    };

    const handlePointerUp = () => {
      isPointerDownRef.current = false;
      emitOrbitDraggingIfChanged(false);
    };

    const handlePointerCancel = () => {
      isPointerDownRef.current = false;
      emitOrbitDraggingIfChanged(false);
    };

    connected?.addEventListener?.('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);

    return () => {
      connected?.removeEventListener?.('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [connected, setOrbitIsDragging]);

  return null;
}
