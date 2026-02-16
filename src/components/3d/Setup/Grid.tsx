import { Grid as GridDrei } from '@react-three/drei';
import { useControls } from 'leva';

export default function Grid() {
  const { gridSize, ...gridConfig } = useControls('Grid', {
    gridSize: [3000, 3000],
    cellSize: { value: 0.6, min: 0, max: 10, step: 0.1 },
    cellThickness: { value: 1, min: 0, max: 5, step: 0.1 },
    cellColor: '#192540',
    sectionSize: { value: 3.3, min: 0, max: 10, step: 0.1 },
    sectionThickness: { value: 1.5, min: 0, max: 5, step: 0.1 },
    sectionColor: '#233047',
    fadeDistance: { value: 750, min: 0, max: 2000, step: 1 },
    fadeStrength: { value: 1, min: 0, max: 1, step: 0.1 },
    followCamera: false,
    infiniteGrid: false,
  }, { collapsed: true });

  return (
    <>
      <GridDrei
        name="grid-drei"
        // drei's Grid is XZ (Y-up). Rotate so it lies on XY (Z-up).
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0, 0.001]}
        args={gridSize}
        {...gridConfig}
        renderOrder={2}
      />
    </>
  );
}
