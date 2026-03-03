import type { HoverSource } from '@/stores/selection-store';

/** Hover highlight in the 3D scene (same for viewport hover and layer list hover). */
const HOVER_HIGHLIGHT = {
  displayColor: '#7bdff2',
  emissive: '#2ec4b6',
  emissiveIntensity: 0.25,
  outlineColor: '#7bdff2',
} as const;

export function getHighlightMaterialParams(opts: {
  meshKey: string;
  hoveredMeshKey?: string | null;
  hoveredSource?: HoverSource | null;
  selectedMeshKey?: string | null;
}) {
  const isSel = opts.selectedMeshKey != null && opts.meshKey === opts.selectedMeshKey;
  const isHov = opts.hoveredMeshKey != null && opts.meshKey === opts.hoveredMeshKey;
  const displayColor = isSel ? '#ffd166' : isHov ? HOVER_HIGHLIGHT.displayColor : 'red';
  const emissive = isSel ? '#ff9f1c' : isHov ? HOVER_HIGHLIGHT.emissive : '#000000';
  const emissiveIntensity = isSel ? 0.35 : isHov ? HOVER_HIGHLIGHT.emissiveIntensity : 0;
  const outlineColor = isHov ? HOVER_HIGHLIGHT.outlineColor : HOVER_HIGHLIGHT.outlineColor;
  return { displayColor, emissive, emissiveIntensity, outlineColor };
}

