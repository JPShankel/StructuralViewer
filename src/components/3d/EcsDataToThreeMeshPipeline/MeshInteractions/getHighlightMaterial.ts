import type { HoverSource } from '@/stores/selection-store';

/** Hover highlight when hovering in the 3D viewport. */
const VIEWPORT_HOVER = {
  displayColor: '#7bdff2',
  emissive: '#2ec4b6',
  emissiveIntensity: 0.25,
  outlineColor: '#7bdff2',
} as const;

/** Hover highlight when hovering over entity in the layout/sidebar list. */
const SIDEBAR_HOVER = {
  displayColor: '#c9a0dc',
  emissive: '#9b59b6',
  emissiveIntensity: 0.25,
  outlineColor: '#b565d8',
} as const;

export function getHighlightMaterialParams(opts: {
  meshKey: string;
  hoveredMeshKey?: string | null;
  hoveredSource?: HoverSource | null;
  selectedMeshKey?: string | null;
}) {
  const isSel = opts.selectedMeshKey != null && opts.meshKey === opts.selectedMeshKey;
  const isHov = opts.hoveredMeshKey != null && opts.meshKey === opts.hoveredMeshKey;
  const hoverStyle = isHov && opts.hoveredSource === 'sidebar' ? SIDEBAR_HOVER : VIEWPORT_HOVER;
  const displayColor = isSel ? '#ffd166' : isHov ? hoverStyle.displayColor : 'red';
  const emissive = isSel ? '#ff9f1c' : isHov ? hoverStyle.emissive : '#000000';
  const emissiveIntensity = isSel ? 0.35 : isHov ? hoverStyle.emissiveIntensity : 0;
  const outlineColor = isHov ? hoverStyle.outlineColor : VIEWPORT_HOVER.outlineColor;
  return { displayColor, emissive, emissiveIntensity, outlineColor };
}

