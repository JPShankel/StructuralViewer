# Hedral Viewer v2 (Three.js Runtime) - Complete Project Layout

## Overview

Hedral Viewer **v2** is a React + Three.js-based 3D building model viewer with an ECS (Entity-Component-System) architecture featuring a modular runtime design.

### Key Features
- **React UI + multi-panel viewer** with tiling and tabbing support
- **ECS-driven data model** using Hedral entities and components  
- **Selection/hover/highlight by `applicationId` (GUID)** with outline rendering
- **Modular Three.js runtime** with clear separation of concerns
- **Three data families: Physical / Analytical / FEA Results** visualization modes
- **Interactive editing**: In-place element modification, drag-to-move, transform gizmos
- **Snap-to-grid/element** controls for precise modeling
- **Standalone + embedded** hosting (WebView/WPF, .NET applications)
- **NuGet packaging** for .NET integration
- **AI agent integration** via WebSocket for model queries and element highlighting

### Architecture Principles

**v2 emphasizes modularity and testability through:**

1. **Engine-agnostic core logic** (`/src/core/`) - Selection, visibility, ECS independent of Three.js
2. **Runtime encapsulation** (`/src/runtime/three/`) - Three.js implementation as a pluggable runtime
3. **Pure visualizers** (`/src/visualizers/`) - ECS → Three.js object generation with minimal side effects
4. **Clear contracts** - Well-defined interfaces between layers (ViewerRuntime, SelectionService, GuidIndex, etc.)

### Data Families

The viewer handles three main families of data that structural and MEP engineers work with:

**1. Physical Elements**
- Real-world building components: beams, columns, walls, floors, braces, footings
- Geometry created by extruding section profiles along paths
- Simple curves and extrusions (not complex BREP surfaces)
- Building shells representing envelope/massing
- Elements include: Beam, Column, Brace, Wall, Floor, Opening, Spread Footing, Strip Footing, Pile Cap, Building Shell

**2. Analytical Elements**
- Simplified models used for calculations
- Nodes, lines (1D members), and shell areas (2D elements)
- Derived from physical elements but may snap to levels/gridlines
- Includes loads, supports, and boundary conditions
- Purely analytical (no physical counterpart)
- Visualized alongside physical elements for analysis workflows

**3. Analysis Results (FEA)**
- Post-solve visualization on meshed analytical model
- Deformations, stresses, forces, bending moments
- Dense result datasets packed and streamed to viewer
- Result contours, deformed shapes, vector fields
- Time-stepping animation for dynamic analysis

**Data-Driven Rendering:**
The viewer is fundamentally data-agnostic. It reads entities and looks for `DisplayValueComponent`, which contains instructions for rendering. The data itself controls how each shape appears.

---

## High-Level Structure

```
hedral-viewer-v2/
├── src/
│   ├── components/                  # React UI shell (viewer + panels + sidebars)
│   │   ├── HedralViewer/            # Root viewer component
│   │   ├── PanelSystem/             # Panel tiling & tabbing system
│   │   ├── Panels/                  # Individual panel implementations
│   │   ├── Sidebars/                # Sidebar containers (left/right)
│   │   ├── ViewOptions/             # Visualization control components
│   │   ├── Inspectors/              # Data inspection components
│   │   ├── Gizmos/                  # 3D manipulation tools
│   │   └── UI/                      # Shared UI components
│   ├── core/                        # Engine-agnostic logic
│   │   ├── ecs/                     # ECS data model & query system
│   │   ├── selection/               # Selection model (engine-agnostic)
│   │   ├── visibility/              # Visibility filtering system
│   │   ├── clipping/                # Clipping plane system
│   │   ├── loaders/                 # Model loading (standalone mode)
│   │   ├── layout/                  # Panel layout management
│   │   └── serialization/           # ECS data serialization
│   ├── runtime/                     # Runtime implementations
│   │   └── three/                   # Three.js runtime
│   │       ├── ViewerRuntime.ts     # Main runtime interface
│   │       ├── scene/               # SceneManager
│   │       ├── camera/              # CameraController
│   │       ├── renderer/            # RendererManager
│   │       ├── postfx/              # Outline/highlight, SSAO, etc.
│   │       ├── input/               # Picking + interactions
│   │       └── indexing/            # GUID → runtime object index
│   ├── visualizers/                 # ECS-to-graphics renderers
│   │   ├── GeometryVisualizer/      # Renders geometry components
│   │   ├── SetoutVisualizer/        # Renders setout components
│   │   ├── AnnotationVisualizer/    # Renders annotation components
│   │   ├── FEAResultsVisualizer/    # Renders FEA analysis results
│   │   ├── ClippingVisualizer/      # Renders clipping box and handles
│   │   └── VisualizerRegistry/      # Manages all visualizers
│   ├── hooks/                       # React hooks
│   ├── contexts/                    # React contexts
│   │   ├── ECSContext/              # Main ECS context
│   │   ├── RuntimeContext/          # Viewer runtime context (NEW in v2)
│   │   ├── SelectionContext/        # Selection state management
│   │   ├── VisibilityContext/       # Visibility state management
│   │   ├── ClippingContext/         # Clipping state management
│   │   └── SidebarContext/          # Sidebar state management
│   ├── types/                       # TypeScript definitions
│   │   ├── runtime.types.ts         # Runtime contracts (NEW in v2)
│   │   ├── ecs.types.ts             # ECS types
│   │   ├── ui.types.ts              # UI component types
│   │   └── contracts.types.ts       # Interface contracts (NEW in v2)
│   ├── utils/                       # Utility functions
│   ├── assets/                      # Icons, styles, etc.
│   └── index.ts                     # Main package export
├── examples/
│   ├── standalone/                  # Standalone web app example
│   └── embedded/                    # Embedded in .NET app example
├── public/
│   └── sample-models/               # Sample ECS data files
├── docs/                            # Documentation
├── tests/                           # Test files
├── dist/                            # Build output (gitignored)
├── nuget/
│   ├── HedralViewer.nuspec         # NuGet package specification
│   ├── build/                       # MSBuild targets (optional)
│   └── content/                     # Files to include in consuming projects
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## Detailed Breakdown

## `/src/components/` - React UI Shell

UI components should **never** directly depend on Three.js objects. They interact with the viewer through:
- Hooks (`useViewerRuntime`, `useSelection`, `useVisibility`, etc.)
- Contexts (ECS, Runtime, Selection, etc.)

### **HedralViewer/** - Root Viewer Component

Responsibilities:
- Mode switching (standalone vs embedded)
- Creates/owns the **ViewerRuntime** instance(s)
- Provides ECS + selection + runtime contexts
- Hosts panel system + sidebars
- Manages sidebar rendering (inline for standalone, portal for embedded)

Key files:
- `HedralViewer.tsx` - Main entry point
- `StandaloneLayout.tsx` - Layout for standalone mode
- `EmbeddedLayout.tsx` - Layout for embedded mode with portals

### **PanelSystem/** - Tiling, Tabbing, Multi-Viewer Layout

Responsibilities:
- Panel layout state (splits/tabs)
- Panel chrome/toolbar
- **Suspended/hidden panels should stop rendering / requestAnimationFrame** (performance optimization)
- Drag-and-drop panel reorganization

Key files:
- `PanelManager.tsx` - Layout orchestration
- `PanelContainer.tsx` - Individual panel wrapper with toolbar
- `TileLayout.tsx` - Tiling logic
- `TabGroup.tsx` - Tab container
- `SplitPane.tsx` - Resizable splits
- `DragHandle.tsx` - Resize handles
- `LayoutRenderer.tsx` - Recursive layout rendering

### **Panels/** - Viewer Canvas + Inspector Panels

Responsibilities:
- 3D viewer canvas panel (renders ViewerRuntime)
- **Three viewing modes: 3D, Floorplan, Elevation**
- Properties/selection/analysis panels (UI only, no Three.js)

**Viewing Modes:**
- **3D Mode** - Full 3D perspective view with orbit controls
- **Floorplan Mode** - Top-down orthographic view (plan view)
- **Elevation Mode** - Side orthographic views (front, back, left, right)

**Context Modes:**
- **None** - Pure 3D model without environmental context
- **2.5D** - Simplified ground plane and reference elements
- **3D (Cesium)** - Real-world geographic context with 3D terrain and satellite imagery (requires project location data)

Key panels:
- `ViewerPanel.tsx` - 3D viewer canvas (owns/renders a ViewerRuntime instance, supports 3D/Floorplan/Elevation modes)
- `PropertiesPanel.tsx` - Element properties inspector
- `ModelTreePanel.tsx` - Hierarchical element browser
- `AnalysisPanel.tsx` - Structural analysis visualization
- `ComparisonPanel.tsx` - Side-by-side model comparison
- `SetoutsPanel.tsx` - Configure setout displays
- `AnnotationsPanel.tsx` - List and manage annotations
- `VisualizerPanel.tsx` - Control visualizer visibility
- `VisibilityPanel.tsx` - Entity visibility controls
- `ClippingPanel.tsx` - Clipping box controls
- `FEAResultsPanel.tsx` - FEA result configuration
- `CustomPanel.tsx` - Template for user-defined panels

### **Sidebars/** - Left (Controls) + Right (Inspection)

**LeftSidebar/** - Visualization Controls
- `LeftSidebar.tsx` - Container component
- `VisualizerSection.tsx` - Visualizer toggles section
- `VisibilitySection.tsx` - Entity visibility controls section
- `ClippingSection.tsx` - Clipping box controls section  
- `DisplaySection.tsx` - Display modes and render settings section
- `ViewSection.tsx` - Camera presets and view controls section

**RightSidebar/** - Data Inspection & Editing
- `RightSidebar.tsx` - Container component
- `SelectionSection.tsx` - Selected entity details section
- `PropertiesSection.tsx` - Entity properties inspector **with editing**
- `AnalysisSection.tsx` - FEA results data display
- `AnnotationsSection.tsx` - Annotation details and editing
- `MeasurementsSection.tsx` - Measurement results display

**Shared/**
- `SidebarSection.tsx` - Collapsible section wrapper
- `SidebarPortal.tsx` - Portal for embedded mode rendering

### **ViewOptions/**, **Inspectors/**, **Gizmos/**, **UI/**

These contain UI-only components that should call into hooks/contexts and not depend on Three.js.

**ViewOptions/** - Visualization control components
- Visibility toggles (Physical/Analytical/Results)
- Context modes (None, 2.5D, 3D with Cesium)
- Display overrides (custom colors, transparency)
- Level/story filtering
- Category filtering (walls, floors, beams, columns)
- Background/theme controls (light/dark mode)
- Snap controls (enable/disable, grid/element snapping)

**Inspectors/** - Data inspection and editing components
- Entity property viewers
- Component editors with validation
- Design property panels
- Multi-entity inspection

**Gizmos/** - 3D manipulation tools
- Transform gizmos (move/rotate/scale)
- Clipping box gizmo
- Measurement tools
- Annotation placement tools

**UI/** - Shared UI components
- Search and filter controls
- Saved views management
- Export and capture tools

---

## `/src/runtime/three/` - Three.js Runtime Engine

**NEW in v2**: The "engine layer" is now explicitly separated and encapsulated. This is where Three.js objects, render loop, input handling, and post-processing live.

### **ViewerRuntime.ts** - Main Runtime Interface

The central runtime contract that components interact with:

```typescript
interface ViewerRuntime {
  // Core Three.js objects
  scene: THREE.Scene;
  camera: THREE.Camera;
  renderer: THREE.WebGLRenderer;
  
  // Services
  sceneManager: SceneManager;
  cameraController: CameraController;
  rendererManager: RendererManager;
  inputManager: InputManager;
  guidIndex: GuidIndex;
  outlineService: OutlineService;
  
  // Viewing mode
  viewMode: 'perspective' | 'floorplan' | 'elevation';
  setViewMode(mode: 'perspective' | 'floorplan' | 'elevation', direction?: 'front' | 'back' | 'left' | 'right'): void;
  
  // Lifecycle
  render(): void;
  resize(width: number, height: number): void;
  dispose(): void;
  
  // State queries
  isRendering(): boolean;
  getPerformanceMetrics(): PerformanceMetrics;
}
```

### **scene/** - SceneManager

Responsibilities:
- Create and own `THREE.Scene`
- Add/remove runtime layers (main geometry, overlays, gizmos)
- Coordinate render ordering and culling strategy
- Manage scene graph hierarchy

Key files:
- `SceneManager.ts` - Main scene orchestrator
- `LayerManager.ts` - Render layer management (geometry, overlays, gizmos)
- `RenderOrder.ts` - Z-ordering and render pass control
- `CullingStrategy.ts` - Frustum and occlusion culling

### **camera/** - CameraController

Responsibilities:
- Orbit/trackball controls (**per-panel instance**)
- **Support for three viewing modes: 3D, Floorplan, Elevation**
- Camera state snapshots (viewpoints)
- Cross-panel camera sync (optional)
- Smooth transitions and animations

**Viewing Mode Support:**
- **3D Mode** - Perspective camera with orbit controls
- **Floorplan Mode** - Orthographic top-down camera (locked to plan view)
- **Elevation Mode** - Orthographic side cameras (front/back/left/right views)

Key files:
- `CameraController.ts` - Main camera control with mode switching
- `OrbitControls.ts` - Orbit interaction logic (3D mode)
- `OrthographicControls.ts` - Pan/zoom for Floorplan and Elevation modes
- `ViewModeManager.ts` - Switch between 3D/Floorplan/Elevation modes
- `ViewpointManager.ts` - Save/restore camera states
- `CameraSync.ts` - Multi-panel camera synchronization
- `CameraTransitions.ts` - Smooth camera animations between modes

### **renderer/** - RendererManager

Responsibilities:
- Create `THREE.WebGLRenderer`
- Resize observer, DPR control, performance tuning
- Optional: multiple render targets/passes
- Context loss recovery

Key files:
- `RendererManager.ts` - Renderer lifecycle management
- `ResizeHandler.ts` - Canvas resize observer
- `PerformanceMonitor.ts` - FPS tracking and adaptive quality
- `RenderTargetManager.ts` - Multiple render targets (optional)

### **postfx/** - Post-Processing Effects

Responsibilities:
- **Outline selection/hover set(s)** (per viewer instance)
- Style configs and theme integration
- SSAO, bloom, color grading (optional)

Key files:
- `OutlinePass.ts` - Selection/hover outline rendering
- `OutlineService.ts` - Manage outline sets and styles (**NEW in v2**)
- `SSAOPass.ts` - Screen-space ambient occlusion (optional)
- `PostProcessPipeline.ts` - Composable effect pipeline

### **input/** - Picking and Interactions

Responsibilities:
- Raycast picking for mouse interactions
- Hover/selection state updates
- **Map from hit object → `applicationId` (GUID)** (**NEW in v2**)
- **Support for entity manipulation (move/copy via gizmos)**
- **Intelligent snapping engine** (grid/element snapping)
- Touch/multi-touch support

Key files:
- `InputManager.ts` - Main input orchestrator
- `RaycasterPicker.ts` - Raycast-based picking
- `HoverTracker.ts` - Mouse hover state
- `SelectionPicker.ts` - Click selection logic
- `TransformGizmo.ts` - Move/rotate/scale gizmo controls (**NEW in v2**)
- `SnappingEngine.ts` - Grid and element snapping logic (**NEW in v2**)
- `TouchHandler.ts` - Touch interaction support

### **indexing/** - GUID → Runtime Object Index

**NEW in v2**: Fast bidirectional lookup between GUIDs and Three.js objects.

Responsibilities:
- **Fast lookup: `applicationId` (GUID) → Three.js object(s)**
- Used for "highlight entities by GUID" and "zoom to selection"
- Reverse lookup: object → GUID
- Visualizers register objects here when creating them

Key files:
- `GuidIndex.ts` - Main GUID indexing system
- `ObjectRegistry.ts` - Register/unregister Three.js objects
- `SelectionResolver.ts` - Resolve selection by GUID

---

## `/src/core/` - Engine-Agnostic Logic

**NEW in v2**: Core logic is now strictly engine-agnostic. No Three.js dependencies here.

### **ecs/** - ECS World, Queries, Mutations

Responsibilities:
- Entity + component storage
- Query APIs for visualizers + inspectors
- **Mutation APIs (move, copy, delete, update components)**
- **Delta tracking system for all entity modifications**
- Mutation history and undo/redo support

Key files:
- `ECSWorld.ts` - Data structure
- `ECSQuery.ts` - Query system for filtering entities
- `ECSMutation.ts` - Mutation operations (move, copy, delete, update)
- `DeltaTracker.ts` - Track all changes as deltas (**NEW in v2**)
- `MutationHistory.ts` - Undo/redo stack (**NEW in v2**)
- `ComponentRegistry.ts` - Component type registry

### **selection/** - Engine-Agnostic Selection Model

**NEW in v2**: Selection logic is now independent of Three.js.

Responsibilities:
- Shared selection model semantics (what selection means, not how it's picked)
- Support separate selection by model type (physical/analytical/FEA)
- Selection state as `applicationId` (GUID) sets

Key files:
- `SelectionManager.ts` - Selection state management
- `SelectionModel.ts` - Selection data structure (GUID sets)
- `SelectionFilters.ts` - Filter selection by criteria

### **visibility/** - Filters, Isolation, Layers

Responsibilities:
- Visibility sets/filters (levels/categories/search)
- Applies to visualizers/runtime draw lists
- Entity visibility as GUID sets

Key files:
- `VisibilityManager.ts` - Central visibility state management
- `FilterSystem.ts` - Entity filtering logic
- `CategoryMapper.ts` - Maps element types to categories
- `LevelExtractor.ts` - Extracts level information from entities
- `VisibilityPresets.ts` - Save/load visibility configurations
- `VisibilityRules.ts` - Rules engine for complex filtering

### **clipping/** - Clipping Volumes and Plane Generation

Responsibilities:
- Clipping box state + plane equations
- Runtime integration: apply clipping planes to materials, include/exclude objects

Key files:
- `ClippingPlaneManager.ts` - Manages six clipping planes (box faces)
- `ClippingBoxTransform.ts` - Transform math for clipping box
- `ClippingGeometry.ts` - Generate clipping plane equations
- `ClippingPresets.ts` - Common clipping configurations

### **loaders/** - Model Loading (Standalone Mode)

Responsibilities:
- Load ECS data from SQLite databases
- Load files locally or from URL
- Build ECS world from SQLite schema
- Progress tracking

Key files:
- `StandaloneLoader.ts` - File/URL loading for standalone mode
- `SQLiteToECSLoader.ts` - Load ECS data from SQLite database
- `ECSSchemaParser.ts` - Parse SQLite schema into ECS components
- Format parsers (SQLite, JSON, custom)

### **layout/** - Panel Layout Management

Responsibilities:
- Panel layout state (splits/tabs)
- Save/load layouts
- Layout presets
- **Saved views management** (camera + visibility + view options)

Key files:
- `LayoutManager.ts` - Layout state management
- `LayoutSerializer.ts` - Save/load layouts
- `LayoutPresets.ts` - Default layout configurations
- `SavedViewsManager.ts` - Manage saved camera positions and view settings (**NEW in v2**)
- `ViewStateSerializer.ts` - Serialize view state (camera + visibility) (**NEW in v2**)

### **serialization/** - ECS Data Serialization

Responsibilities:
- JSON serialization/deserialization
- Binary format support (optional)
- Data compression utilities

Key files:
- `ECSSerializer.ts` - JSON serialization
- `ECSDeserializer.ts` - JSON deserialization

---

## Geometry Pipeline & Data Model

### Coordinate System & Units

The Hedral Viewer uses a **left-handed coordinate system** with **Z as up**:
- **X axis**: positive to the right
- **Y axis**: positive forward
- **Z axis**: positive upward

**Native units**: **inches**

This convention applies across all geometry, transforms, camera behavior, and navigation interactions.

### ECS Geometry Components

Scene geometry is stored in the ECS using two primary component types:

#### **DisplayValueComponent**

Contains **zero or more display specifications**, each consisting of:
- **Geometry specification** (mesh, line, or instance)
- **Material specification** (hex color + opacity)

**Material specification:**
```typescript
interface MaterialSpec {
  hexColor: string;        // e.g., "#FF8800"
  opacity: number;         // 0.0 to 1.0
}
```

**Geometry types:**

1. **Mesh** - Triangle mesh geometry
   ```typescript
   interface MeshGeometry {
     type: 'mesh';
     vertices: [number, number, number][];  // Array of [x, y, z] triplets
     faces: [number, number, number][];     // Array of vertex index triplets
   }
   ```

2. **Line** - Line segment with thickness
   ```typescript
   interface LineGeometry {
     type: 'line';
     start: [number, number, number];
     end: [number, number, number];
     thickness: number;
   }
   ```

3. **Instance** - Reference to instanced geometry
   ```typescript
   interface InstanceGeometry {
     type: 'instance';
     geometry_id: string;                   // GUID reference
     scale: [number, number, number];
     origin: [number, number, number];
     rotation: [number, number, number, number];  // Quaternion [x, y, z, w]
   }
   ```

#### **GeometryInstanceComponent**

Defines reusable geometry that can be instanced multiple times:
- Contains mesh data in same format as DisplayValueComponent
- Stored in **geometry instance store**
- Geometries are **unit sized** (within unit cube at origin)
- **Transformed by DisplayValueComponent** instance data when added to scene

### JSON Examples

**Display Specification:**
```json
{
  "geometry": {
    "type": "mesh",
    "vertices": [
      [0.0, 0.0, 0.0],
      [1.0, 0.0, 0.0],
      [0.0, 1.0, 0.0]
    ],
    "faces": [
      [0, 1, 2]
    ]
  },
  "material": {
    "hexColor": "#FF8800",
    "opacity": 0.8
  }
}
```

**Mesh Geometry:**
```json
{
  "type": "mesh",
  "vertices": [
    [0.0, 0.0, 0.0],
    [1.0, 0.0, 0.0],
    [0.0, 1.0, 0.0],
    [0.0, 0.0, 1.0]
  ],
  "faces": [
    [0, 1, 2],
    [0, 1, 3],
    [0, 2, 3],
    [1, 2, 3]
  ]
}
```

**Line Geometry:**
```json
{
  "type": "line",
  "start": [0.0, 0.0, 0.0],
  "end": [10.0, 0.0, 0.0],
  "thickness": 0.125
}
```

**Instance Geometry:**
```json
{
  "type": "instance",
  "geometry_id": "a34b79b6-76f6-4b39-bf32-1d7d52feea2d",
  "scale": [2.0, 1.0, 0.5],
  "origin": [10.0, 0.0, 3.0],
  "rotation": [0.0, 0.0, 0.0, 1.0]
}
```

### Geometry Processing Pipeline

```
DisplayValueComponent → GeometryVisualizer → Three.js Geometry → Scene
                                ↓
                        Geometry Instance Store
                                ↑
                    GeometryInstanceComponent
```

**Pipeline steps:**

1. **Load GeometryInstanceComponents** → Build geometry instance store
   - Parse mesh data
   - Normalize to unit cube
   - Store by GUID in instance registry

2. **Process DisplayValueComponents** → Create scene objects
   - **Mesh**: Convert to `THREE.BufferGeometry` + `THREE.Mesh`
   - **Line**: Convert to `THREE.Line` or thick line using custom shader
   - **Instance**: Lookup geometry from store, create `THREE.InstancedMesh` or transformed clone

3. **Apply Materials** → Material specification to Three.js material
   - Parse hex color to `THREE.Color`
   - Apply opacity (enable transparency if < 1.0)

4. **Register with GuidIndex** → Map `applicationId` to Three.js objects

5. **Add to Scene** → Via SceneManager layer system

### Setouts and Grids

**Setout Components:**

Setouts are labeled line systems derived from entities containing:
- `LevelDefinitionComponent` - Defines horizontal level planes
- `GridLineComponent` - Defines grid lines and labels

**Infinite Grid Planes:**

In addition to grid line geometry, infinite grid planes are derived from `LevelDefinitionComponent`:
- **Horizontal planes** at elevation values
- **Angled planes** (if needed) specified as 4D plane vector (normal + scalar offset)
- Visual implementation based on That Open Engine's ground plane component
- Self-contained component, can be reused rather than rewritten

**SetoutVisualizer Processing:**

```
LevelDefinitionComponent → Infinite grid plane at elevation
GridLineComponent → Labeled grid lines + labels (HTML overlay)
```

### ECS Component Type Definitions

**DisplayValueComponent**
```typescript
type: 'displayValue'
data: {
  displaySpecs: {
    geometry: MeshGeometry | LineGeometry | InstanceGeometry;
    material: MaterialSpec;
  }[];
}

interface MaterialSpec {
  hexColor: string;        // e.g., "#FF8800"
  opacity: number;         // 0.0 to 1.0
}

interface MeshGeometry {
  type: 'mesh';
  vertices: [number, number, number][];
  faces: [number, number, number][];
}

interface LineGeometry {
  type: 'line';
  start: [number, number, number];
  end: [number, number, number];
  thickness: number;
}

interface InstanceGeometry {
  type: 'instance';
  geometry_id: string;                    // GUID reference
  scale: [number, number, number];
  origin: [number, number, number];
  rotation: [number, number, number, number];  // Quaternion
}
```

**GeometryInstanceComponent**
```typescript
type: 'geometryInstance'
data: {
  geometry_id: string;                    // GUID for this geometry
  meshData: {
    vertices: [number, number, number][];
    faces: [number, number, number][];
  };
  // Geometry is normalized to unit cube at origin
  bounds: {
    min: [number, number, number];
    max: [number, number, number];
  };
}
```

**LevelDefinitionComponent**
```typescript
type: 'levelDefinition'
data: {
  elevation: number;                      // Z coordinate in inches
  name: string;                           // "Level 1", "Roof", etc.
  showPlane: boolean;
  planeOpacity?: number;
  planeColor?: string;
  // Optional: angled plane support
  planeVector?: [number, number, number, number];  // Normal (x,y,z) + offset
}
```

**GridLineComponent**
```typescript
type: 'gridLine'
data: {
  gridType: 'horizontal' | 'vertical';
  orientation: 'x' | 'y' | 'z';
  position: number;                       // Position along axis (inches)
  extent: [number, number];               // Start and end points (inches)
  label?: string;                         // Grid label (e.g., "A", "1")
  lineStyle: 'solid' | 'dashed' | 'dotted';
  color: string;
  lineWidth: number;
}
```

---

## `/src/visualizers/` - ECS → Three.js Object Generation

**Visualizers should be pure ECS → Three.js object generation**, with minimal side effects.

### Key Principles (v2)

1. **Register created objects** with the runtime's `GuidIndex` (map `applicationId` → object)
2. **Respect visibility/clipping** from core services
3. **Update on ECS changes**, rebuild objects as needed
4. **Minimal state**, ideally stateless transformations

### **GeometryVisualizer/**

Responsibilities:
- Process `DisplayValueComponent` and `GeometryInstanceComponent`
- Convert ECS geometry specifications → `THREE.Mesh` / `THREE.Line` / `THREE.InstancedMesh`
- Build and manage geometry instance store
- Handle material updates, LOD, and render layers
- **Register meshes with GuidIndex by `applicationId`**

**Geometry Processing:**
- **Mesh geometries** → `THREE.BufferGeometry` with position/index attributes
- **Line geometries** → `THREE.Line` or thick lines via custom shader
- **Instance geometries** → Lookup from instance store, create instances or clones
- Material conversion: hex color + opacity → `THREE.MeshStandardMaterial`

Key files:
- `GeometryVisualizer.tsx` - Main geometry visualizer
- `MeshBuilder.ts` - Build Three.js meshes from mesh specifications
- `LineBuilder.ts` - Build Three.js lines from line specifications
- `InstanceBuilder.ts` - Process instanced geometry references
- `GeometryInstanceStore.ts` - Manage reusable geometry library (**NEW**)
- `MaterialApplicator.ts` - Convert material specs to Three.js materials
- `InstancedRenderer.ts` - Optimized rendering for repeated elements
- `LODGenerator.ts` - Generate LOD from geometry components

### **FEAResultsVisualizer/**

Responsibilities:
- Render deformations and scalar contours
- Provide probe/pick support for nodes/elements
- Color mapping and legends

Key files:
- `FEAResultsVisualizer.tsx` - Main FEA results visualizer
- `DeformationRenderer.ts` - Render displaced geometry/deformation shapes
- `StressContourRenderer.ts` - Color-coded stress/strain contours
- `VectorFieldRenderer.ts` - Force/displacement vector arrows
- `ReactionRenderer.ts` - Support reactions visualization
- `LoadRenderer.ts` - Applied loads visualization
- `AnimationController.ts` - Time-stepping for dynamic analysis
- `ColorMapGenerator.ts` - Generate color gradients for result values
- `LegendRenderer.ts` - Render color scale legends (HTML/CSS overlay)

### **SetoutVisualizer/**

Responsibilities:
- Process `LevelDefinitionComponent` and `GridLineComponent`
- Render grid lines from setout components
- Render infinite grid planes at level elevations
- Render grid labels (HTML/CSS overlay)
- Render level markers

**Setout Processing:**
- **LevelDefinitionComponent** → Infinite horizontal grid plane at elevation
- **GridLineComponent** → Grid line geometry + labels
- Grid planes use That Open Engine's ground plane component (reused, not rewritten)
- Support for angled planes via 4D plane vector (if needed)

Key files:
- `SetoutVisualizer.tsx` - Main setout visualizer
- `GridLineRenderer.ts` - Render grid lines from setout components
- `LevelPlaneRenderer.ts` - Render infinite grid planes at level elevations
- `GridLabelRenderer.ts` - Render grid labels (HTML/CSS overlay)
- `LevelMarkerRenderer.ts` - Render level markers

### **AnnotationVisualizer/**, **ClippingVisualizer/**

Similar structure - pure ECS → Three.js transformations with GUID registration.

### **VisualizerRegistry/**

Responsibilities:
- Central registry of all visualizers
- Orchestrates visualizer updates
- Manages visualizer lifecycle

Key files:
- `VisualizerRegistry.ts` - Registry and manager
- `VisualizerHooks.ts` - Hooks for visualizer lifecycle

---

## `/src/hooks/` - React Hooks

**v2 emphasizes hooks that hide implementation details:**

### Core Hooks

- `useECS()` - Access ECS world and operations
- `useViewerRuntime()` - Get runtime, scene query, perf metrics (**NEW in v2**)
- `useSelection()` - Engine-agnostic selection state (**NEW in v2**)
- `useHighlightByApplicationId()` - GUID highlighting using GuidIndex (**NEW in v2**)
- `useViewpoints()` - Camera snapshots (**NEW in v2**)
- `useVisibility()` - Access visibility context
- `useClipping()` - Access clipping context
- `useSidebar()` - Access sidebar context

### Specialized Hooks

- `useEntity(entityId)` - Get specific entity
- `useComponent(entityId, componentType)` - Get specific component
- `useFilteredEntities()` - Get entities passing visibility filters
- `useFEAResults()` - Access FEA result components
- `useClippingGizmo()` - Clipping box interaction logic
- `useVisualizerSettings()` - Control visualizer display settings
- `useViewMode()` - Get/set viewing mode (3D/Floorplan/Elevation) (**NEW in v2**)
- `useEntityMutations()` - Move, copy, delete operations (**NEW in v2**)
- `useDeltaTracking()` - Access delta history and undo/redo (**NEW in v2**)
- `useComponentEditor()` - Edit component values in right sidebar (**NEW in v2**)
- `useSavedViews()` - Manage saved camera positions and view states (**NEW in v2**)
- `useSnapping()` - Control grid/element snapping behavior (**NEW in v2**)
- `useAIAgent()` - Connect to and interact with AI agent (**NEW in v2**)

---

## `/src/contexts/` - React Contexts

### Core Contexts

**ECSContext** - Main ECS context
- ECS world and query access
- Entity/component operations (CRUD)
- **Mutation operations (move, copy, delete)**
- **Delta tracking and undo/redo**

**RuntimeContext** (**NEW in v2**) - Viewer runtime context
- Access to ViewerRuntime instance
- Scene, camera, renderer references
- Performance metrics

**SelectionContext** - Selection state management
- Selection by `applicationId` (GUID)
- Hover state
- Selection change events

**VisibilityContext** - Visibility state management
- Visualizer visibility states
- Entity visibility filters
- Visibility presets

**ClippingContext** - Clipping state management
- Clipping box state
- Clipping planes
- Manipulation mode

**SidebarContext** - Sidebar state management
- Left/right sidebar state
- Portal targets for embedded mode

---

## `/src/types/` - TypeScript Definitions

### Runtime Contracts (**NEW in v2**)

**runtime.types.ts**
```typescript
interface ViewerRuntime {
  // Core Three.js objects
  scene: THREE.Scene;
  camera: THREE.Camera;
  renderer: THREE.WebGLRenderer;
  
  // Services
  sceneManager: SceneManager;
  cameraController: CameraController;
  rendererManager: RendererManager;
  inputManager: InputManager;
  guidIndex: GuidIndex;
  outlineService: OutlineService;
  
  // Viewing mode (NEW in v2)
  viewMode: 'perspective' | 'floorplan' | 'elevation';
  setViewMode(mode: 'perspective' | 'floorplan' | 'elevation', direction?: 'front' | 'back' | 'left' | 'right'): void;
  
  // Lifecycle
  render(): void;
  resize(width: number, height: number): void;
  dispose(): void;
  
  // State queries
  isRendering(): boolean;
  getPerformanceMetrics(): PerformanceMetrics;
}

interface SelectionService {
  select(applicationIds: string[]): void;
  hover(applicationId: string | null): void;
  clear(): void;
  getSelection(): string[];
  getHover(): string | null;
  // Events
  onSelectionChange(handler: (ids: string[]) => void): () => void;
}

interface GuidIndex {
  register(applicationId: string, object: THREE.Object3D): void;
  unregister(applicationId: string, object: THREE.Object3D): void;
  lookup(applicationId: string): THREE.Object3D[];
  reverseLookup(object: THREE.Object3D): string | null;
  clear(): void;
}

interface OutlineService {
  setSelectionSet(applicationIds: string[]): void;
  setHoverSet(applicationIds: string[]): void;
  setHighlightSet(applicationIds: string[]): void;
  clearAll(): void;
  updateOutlinePass(): void;
}
```

### Other Type Files

- `ecs.types.ts` - All ECS component type definitions
- `ui.types.ts` - UI component types
- `contracts.types.ts` - Interface contracts between layers

---

## Key Runtime Contracts (v2)

### ViewerRuntime Interface

The main interface between UI components and the Three.js engine:

```typescript
interface ViewerRuntime {
  // Core Three.js objects
  scene: THREE.Scene;
  camera: THREE.Camera;
  renderer: THREE.WebGLRenderer;
  
  // Services
  sceneManager: SceneManager;
  cameraController: CameraController;
  rendererManager: RendererManager;
  inputManager: InputManager;
  guidIndex: GuidIndex;
  outlineService: OutlineService;
  
  // Lifecycle
  render(): void;
  resize(width: number, height: number): void;
  dispose(): void;
  
  // State queries
  isRendering(): boolean;
  getPerformanceMetrics(): PerformanceMetrics;
}
```

### Selection Service

Engine-agnostic selection management:

```typescript
interface SelectionService {
  // Selection operations (by GUID)
  select(applicationIds: string[]): void;
  addToSelection(applicationIds: string[]): void;
  removeFromSelection(applicationIds: string[]): void;
  clearSelection(): void;
  
  // Hover operations
  hover(applicationId: string | null): void;
  
  // Queries
  getSelection(): string[];
  getHover(): string | null;
  isSelected(applicationId: string): boolean;
  
  // Events
  onSelectionChange(handler: (ids: string[]) => void): () => void;
  onHoverChange(handler: (id: string | null) => void): () => void;
}
```

### GUID Index

Fast bidirectional GUID ↔ Three.js object mapping:

```typescript
interface GuidIndex {
  // Register objects by GUID
  register(applicationId: string, object: THREE.Object3D): void;
  unregister(applicationId: string, object: THREE.Object3D): void;
  
  // Lookup operations
  lookup(applicationId: string): THREE.Object3D[];
  reverseLookup(object: THREE.Object3D): string | null;
  
  // Bulk operations
  lookupMany(applicationIds: string[]): Map<string, THREE.Object3D[]>;
  
  // Utilities
  clear(): void;
  getRegisteredCount(): number;
}
```

### Outline Service

Manage outline rendering for selection/hover/highlights:

```typescript
interface OutlineService {
  // Set outline targets (by GUID)
  setSelectionSet(applicationIds: string[]): void;
  setHoverSet(applicationIds: string[]): void;
  setHighlightSet(applicationIds: string[]): void;
  
  // Clear operations
  clearSelection(): void;
  clearHover(): void;
  clearHighlight(): void;
  clearAll(): void;
  
  // Style configuration
  setOutlineStyle(style: OutlineStyle): void;
  
  // Update rendering
  updateOutlinePass(): void;
}

interface OutlineStyle {
  selectionColor?: THREE.Color;
  selectionThickness?: number;
  hoverColor?: THREE.Color;
  hoverThickness?: number;
  highlightColor?: THREE.Color;
  highlightThickness?: number;
}
```

---

## Delta System & Mutation Operations

**NEW in v2**: All entity modifications are tracked as deltas for undo/redo and persistence.

### Mutation Operations

The viewer supports the following entity mutation operations:

**Move Operations:**
- `moveEntity(entityId, newPosition)` - Move entity to new position
- `moveEntities(entityIds, offset)` - Move multiple entities by offset

**Copy Operations:**
- `copyEntity(entityId)` - Duplicate entity with new GUID
- `copyEntities(entityIds)` - Duplicate multiple entities

**Delete Operations:**
- `deleteEntity(entityId)` - Remove entity from ECS world
- `deleteEntities(entityIds)` - Remove multiple entities

**Update Operations:**
- `updateComponent(entityId, componentType, data)` - Modify component data
- `updateComponents(updates)` - Batch component updates

### Delta Tracking System

```typescript
interface EntityDelta {
  type: 'create' | 'update' | 'delete' | 'move' | 'copy';
  timestamp: string;
  entityId: string;
  
  // For create/copy operations
  entity?: Entity;
  
  // For update operations
  componentType?: ComponentType;
  previousValue?: any;
  newValue?: any;
  
  // For move operations
  previousPosition?: [number, number, number];
  newPosition?: [number, number, number];
  
  // For delete operations
  deletedEntity?: Entity;
}

interface DeltaTracker {
  // Track mutations
  recordDelta(delta: EntityDelta): void;
  
  // Undo/Redo
  undo(): EntityDelta | null;
  redo(): EntityDelta | null;
  canUndo(): boolean;
  canRedo(): boolean;
  
  // History
  getHistory(): EntityDelta[];
  clearHistory(): void;
  
  // Delta export (for persistence)
  exportDeltas(): EntityDelta[];
  importDeltas(deltas: EntityDelta[]): void;
}
```

### Mutation History

```typescript
interface MutationHistory {
  undoStack: EntityDelta[];
  redoStack: EntityDelta[];
  maxHistorySize: number;
  
  push(delta: EntityDelta): void;
  undo(): EntityDelta | null;
  redo(): EntityDelta | null;
  clear(): void;
}
```

### Component Editing in Right Sidebar

The right sidebar's PropertiesSection allows direct editing of component values:

```typescript
interface ComponentEditor {
  // Edit component value
  editComponent(
    entityId: string,
    componentType: ComponentType,
    field: string,
    value: any
  ): void;
  
  // Validate before applying
  validateEdit(
    componentType: ComponentType,
    field: string,
    value: any
  ): boolean;
  
  // Cancel editing (revert to previous value)
  cancelEdit(entityId: string, componentType: ComponentType): void;
}
```

### Integration with Embedded Mode

In embedded mode, deltas can be:
- **Sent to host app** for persistence
- **Applied to host database** through callbacks
- **Synced across multiple viewers** in real-time

```typescript
interface HedralViewerProps {
  // ... other props
  
  // Mutation callbacks (embedded mode)
  onEntityMutation?: (delta: EntityDelta) => void;
  onBatchMutations?: (deltas: EntityDelta[]) => void;
  
  // Apply deltas from host
  applyDeltas?: (deltas: EntityDelta[]) => void;
}
```

---

## AI Agent Integration

**NEW in v2**: WebSocket-based AI agent system for model queries and intelligent highlighting.

### AI Agent Architecture

The viewer integrates with a FastAPI-based AI agent server that can:
- Query the ECS model and answer questions about elements
- Highlight relevant entities in response to user queries
- Provide design suggestions based on model analysis
- Execute ECS tools locally via client-side requests

### WebSocket Communication

```typescript
interface AIAgentConnection {
  // WebSocket connection
  connect(url: string): Promise<void>;
  disconnect(): void;
  
  // Message handling
  sendMessage(message: string): void;
  onMessage(handler: (response: AgentResponse) => void): () => void;
  
  // ECS tool execution
  executeTool(toolName: string, params: any): Promise<any>;
}

interface AgentResponse {
  type: 'message' | 'highlight' | 'tool_request';
  content: string;
  
  // For highlight responses
  entityIds?: string[];
  
  // For tool requests
  toolName?: string;
  toolParams?: any;
}
```

### Agent Tools

The agent can request execution of local ECS tools:

```typescript
interface AgentToolRegistry {
  // ECS query tools
  'query_entities': (filter: EntityFilter) => Entity[];
  'get_entity': (applicationId: string) => Entity | null;
  'get_component': (applicationId: string, type: ComponentType) => Component | null;
  
  // Highlight tools
  'highlight_entities': (applicationIds: string[]) => void;
  'clear_highlights': () => void;
  
  // Analysis tools
  'get_element_count': (type?: string) => number;
  'get_level_elements': (levelName: string) => Entity[];
  'measure_distance': (id1: string, id2: string) => number;
}
```

### Integration with Viewer

The AI agent can trigger viewer operations:

```typescript
// In ViewerPanel or HedralViewer
const { connectAgent, sendMessage } = useAIAgent();

useEffect(() => {
  // Connect to local agent server
  connectAgent('ws://localhost:8000/agents/ws');
  
  return () => disconnectAgent();
}, []);

// Handle agent requests for highlighting
useEffect(() => {
  const unsubscribe = onAgentHighlight((entityIds) => {
    setSelection(entityIds); // Use selection system
    // or
    highlightByApplicationId(entityIds); // Use highlight system
  });
  
  return unsubscribe;
}, []);
```

### UI Components

**AIAgentPanel** - Chat interface for AI interaction
- Message history display
- Input field for queries
- Tool execution status
- Entity highlight visualization

---

## Data Flow (Standalone vs Embedded)

### Standalone Mode

```
SQLite Database File → Loader → SQLite Parser → ECS World → Visualizers → ViewerRuntime → Three.js Scene
```

**Data sources:**
- Local SQLite database file upload
- SQLite database from URL
- Drag-and-drop SQLite files

### Embedded Mode

```
.NET Host App → ECS Snapshot / Mutation Stream → ECS World → Visualizers → ViewerRuntime → Three.js Scene
                     ↓                                ↑
                Delta Events ←──────────────── Entity Mutations (move/copy/delete/edit)
```

**Data sources:**
- Host app passes ECS world as JSON
- Host app sends mutation events
- **Viewer sends deltas back to host for persistence**
- Bidirectional updates via callbacks

---

## Component Hierarchy

```
HedralViewer (mode selector)
  └─ RuntimeContext.Provider (NEW in v2 - provides ViewerRuntime)
      └─ ECSContext.Provider
          ├─ SelectionContext.Provider (uses GuidIndex + OutlineService)
          ├─ VisibilityContext.Provider
          ├─ ClippingContext.Provider
          └─ SidebarContext.Provider
              ├─ LeftSidebar (portal in embedded mode)
              ├─ PanelManager
              │   └─ LayoutRenderer
              │       ├─ SplitPane (recursive)
              │       ├─ TabGroup
              │       └─ PanelContainer
              │           └─ ViewerPanel (renders ViewerRuntime)
              └─ RightSidebar (portal in embedded mode)
```

---

## Build and Packaging

### NPM Scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "build:nuget": "npm run build && npm run pack:nuget",
    "pack:nuget": "nuget pack nuget/HedralViewer.nuspec",
    "test": "vitest",
    "typecheck": "tsc --noEmit"
  }
}
```

### Key Dependencies

```json
{
  "dependencies": {
    "react": "^18.x",
    "three": "^0.160.0",
    "@react-three/fiber": "^8.15.0",
    "@react-three/drei": "^9.92.0",
    "zustand": "^4.4.0"
  }
}
```

### NuGet Package Structure

```
HedralViewer.nupkg
├── wwwroot/lib/hedral-viewer/
│   ├── hedral-viewer.js           # UMD bundle
│   ├── hedral-viewer.esm.js       # ES module bundle
│   ├── hedral-viewer.css          # Bundled styles
│   └── assets/                    # Images, fonts, etc.
├── types/
│   └── hedral-viewer.d.ts         # TypeScript definitions
└── docs/                          # Documentation
```

---

## Summary of v2 Improvements

### 1. **Modular Runtime Architecture**
- Clear separation: UI → Core Logic → Runtime
- ViewerRuntime as explicit interface
- Testable, swappable runtime implementations

### 2. **GUID-Based Selection** (`applicationId`)
- Engine-agnostic selection model
- Fast GUID → object lookup via GuidIndex
- Outline rendering driven by GUID sets

### 3. **Explicit Service Contracts**
- SelectionService - selection semantics
- GuidIndex - GUID ↔ object mapping
- OutlineService - outline set management
- Clear interfaces, easy to test and mock

### 4. **Pure Visualizers**
- Minimal side effects
- Register objects with GuidIndex
- Respect visibility/clipping from core
- Easy to add new visualizers

### 5. **Panel Performance**
- Suspended/hidden panels stop rendering
- Per-panel ViewerRuntime instances
- Efficient multi-viewer support

### 6. **Dual Hosting**
- Standalone: SQLite database loading + inline sidebars
- Embedded: ECS from host + portal sidebars
- Same codebase, different entry points

### 7. **Entity Mutation System** (**NEW**)
- Move, copy, delete operations on entities
- Component value editing in right sidebar
- Transform gizmos for interactive manipulation
- Delta tracking for all modifications
- Undo/redo support
- Delta export for persistence and sync

### 8. **View Management & Navigation** (**NEW**)
- Saved views with camera + visibility states
- Context modes: None, 2.5D, 3D (with optional Cesium integration)
- Multi-panel viewports (tiling and tabbing)
- Independent or synchronized view controls
- Automated screenshot capture from saved viewpoints

### 9. **Intelligent Snapping & Tools** (**NEW**)
- Grid snapping (configurable increment)
- Element snapping (endpoints, midpoints, centers)
- Measurement tools (distance, angle, area)
- Focus/fit-to-view on selection
- Search and filter by properties

### 10. **AI Agent Integration** (**NEW**)
- WebSocket connection to FastAPI agent server
- Natural language queries about model elements
- Intelligent entity highlighting from agent responses
- Local ECS tool execution via agent requests

---

This v2 architecture provides a solid foundation for scalable, performant, and maintainable 3D visualization with clear separation of concerns and well-defined contracts between layers.
