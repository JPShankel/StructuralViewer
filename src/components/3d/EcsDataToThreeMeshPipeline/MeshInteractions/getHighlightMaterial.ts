export function getHighlightMaterialParams(opts: {
  meshKey: string;
  hoveredMeshKey?: string | null;
  selectedMeshKey?: string | null;
}) {
  const isSel = opts.selectedMeshKey != null && opts.meshKey === opts.selectedMeshKey;
  const isHov = opts.hoveredMeshKey != null && opts.meshKey === opts.hoveredMeshKey;
  const displayColor = isSel ? '#ffd166' : isHov ? '#7bdff2' : 'red';
  const emissive = isSel ? '#ff9f1c' : isHov ? '#2ec4b6' : '#000000';
  const emissiveIntensity = isSel ? 0.35 : isHov ? 0.25 : 0;
  return { displayColor, emissive, emissiveIntensity };
}

