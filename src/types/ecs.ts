/**
 * ECS entity/component serialization shapes found in `Entities.json_data`.
 *
 * The current DB uses a compact JSON format:
 * - `id` (content hash), `appId` (stable GUID), `projId`
 * - `uc`: unique components array
 * - `cs`: component sets dictionary (empty in current DB, but supported)
 * - `tags`: tag type strings
 */

export const KNOWN_ENTITY_TYPES = [
  'Beam',
  'Brace',
  'Column',
  'Floor',
  'GridLine',
  'Level',
  'ProjectSettings',
  'Report',
  'Site',
  'SpreadFooting',
  'Wall',
] as const;

export type KnownEntityType = (typeof KNOWN_ENTITY_TYPES)[number];

export const KNOWN_TAG_TYPES = [
  'Hedral.EntityCore.Engine.Core.PhysicalTag',
  'Hedral.EntityCore.Components.Visualization.ManualDisplayValueTag',
  'Hedral.EntityCore.Components.Elements.Physical.SpreadFootingTag',
  'Hedral.EntityCore.Components.Elements.Physical.WallTag',
  'Hedral.EntityCore.Components.Site.SiteTag',
  'Hedral.EntityCore.Components.CalcsAndReports.ReportTag',
] as const;

export type KnownTagType = (typeof KNOWN_TAG_TYPES)[number];

export const KNOWN_COMPONENT_TYPES = [
  'Hedral.EntityCore.Components.CalcsAndReports.ReportBlocksComponent',
  'Hedral.EntityCore.Components.CalcsAndReports.ReportComponent',
  'Hedral.EntityCore.Components.CalcsAndReports.ReportPagesComponent',
  'Hedral.EntityCore.Components.CalcsAndReports.ReportSectionsComponent',
  'Hedral.EntityCore.Components.Elements.Physical.BeamComponent',
  'Hedral.EntityCore.Components.Elements.Physical.BeamInsertionLineGeometry',
  'Hedral.EntityCore.Components.Elements.Physical.BraceComponent',
  'Hedral.EntityCore.Components.Elements.Physical.BraceInsertionLineGeometry',
  'Hedral.EntityCore.Components.Elements.Physical.ColumnComponent',
  'Hedral.EntityCore.Components.Elements.Physical.ColumnComponentByPoint',
  'Hedral.EntityCore.Components.Elements.Physical.ColumnInsertionLineGeometry',
  'Hedral.EntityCore.Components.Elements.Physical.FloorBoundaryGeometryComponent',
  'Hedral.EntityCore.Components.Elements.Physical.FloorComponent',
  'Hedral.EntityCore.Components.Elements.Physical.FloorSurfaceGeometryComponent',
  'Hedral.EntityCore.Components.Elements.Physical.SpreadFootingComponent',
  'Hedral.EntityCore.Components.Elements.Physical.SpreadFootingGeometryComponent',
  'Hedral.EntityCore.Components.Elements.Physical.WallComponent',
  'Hedral.EntityCore.Components.Project.ProjectCodeSettingsComponent',
  'Hedral.EntityCore.Components.Project.ProjectMetadataComponent',
  'Hedral.EntityCore.Components.Project.ProjectSettingsTag',
  'Hedral.EntityCore.Components.Setout.EndLevelDependency',
  'Hedral.EntityCore.Components.Setout.GridLineComponent',
  'Hedral.EntityCore.Components.Setout.LevelDefinitionComponent',
  'Hedral.EntityCore.Components.Setout.LevelDependency',
  'Hedral.EntityCore.Components.Setout.StartLevelDependency',
  'Hedral.EntityCore.Components.Site.HazardStatusComponent',
  'Hedral.EntityCore.Components.Site.SeismicHazardComponent',
  'Hedral.EntityCore.Components.Site.SiteLocationCoordinateComponent',
  'Hedral.EntityCore.Components.Site.SiteParametersComponent',
  'Hedral.EntityCore.Components.Site.SiteTag',
  'Hedral.EntityCore.Components.Site.SnowHazardComponent',
  'Hedral.EntityCore.Components.Site.WindHazardComponent',
  'Hedral.EntityCore.Components.Visualization.DisplayValueComponent',
] as const;

export type KnownComponentType = (typeof KNOWN_COMPONENT_TYPES)[number];

export interface EcsSerializedComponent<
  TType extends string = string,
  TData = unknown,
> {
  /** Fully-qualified .NET type name */
  _t: TType;
  /** Component data */
  d: TData;
}

export interface EcsSerializedEntityJson {
  /** Content hash */
  id: string;
  /** Stable GUID */
  appId: string;
  projId: string;
  /** Unique components */
  uc: EcsSerializedComponent[];
  /** Component sets (dictionary of component-type -> components[]) */
  cs: Record<string, EcsSerializedComponent[]>;
  /** Tag type strings */
  tags: string[];
  /** Optional origin metadata */
  origin?: unknown;
}

// ─────────────────────────────────────────────────────────────────────────────
// Common geometry helpers found in DB payloads
// ─────────────────────────────────────────────────────────────────────────────

export interface EcsPoint3 {
  x: number;
  y: number;
  z: number;
}

export interface EcsLine3ByPoints {
  startPoint: EcsPoint3;
  endPoint: EcsPoint3;
}

// ─────────────────────────────────────────────────────────────────────────────
// Known component payloads (as observed in hedral-data.db)
// ─────────────────────────────────────────────────────────────────────────────

export interface EcsEntityMarkerComponentData {
  entityTypeName: KnownEntityType | string;
}

export interface EcsBeamInsertionLineGeometryData {
  line: EcsLine3ByPoints;
}

export interface EcsBraceInsertionLineGeometryData {
  line: EcsLine3ByPoints;
}

export interface EcsColumnComponentByPointData {
  point: EcsPoint3;
}

export interface EcsColumnInsertionLineGeometryData {
  line: EcsLine3ByPoints;
}

export interface EcsLevelDependencyData {
  levelEntityId: string;
}

export interface EcsStartLevelDependencyData {
  startLevelEntityId: string;
}

export interface EcsEndLevelDependencyData {
  endLevelEntityId: string;
}

export interface EcsGridLineComponentData extends EcsEntityMarkerComponentData {
  gridlineName: string;
  line: EcsLine3ByPoints;
}

export interface EcsLevelDefinitionComponentData extends EcsEntityMarkerComponentData {
  levelId: string;
  levelName: string;
  levelSortIndex: number;
  elevation: number;
}

export interface EcsFloorBoundary {
  vertexCount: number;
  points: EcsPoint3[];
}

export interface EcsFloorBoundaryGeometryComponentData {
  boundary: EcsFloorBoundary;
}

export interface EcsFloorSurfaceGeometryComponentData {
  surface: {
    boundary: EcsFloorBoundary;
  };
}

export interface EcsSpreadFootingComponentData extends EcsEntityMarkerComponentData {
  materialEntityId?: string;
  topOffset?: number;
  thickness?: number;
  soilBearingCapacity?: number;
}

export interface EcsSpreadFootingGeometryComponentData {
  centerPoint: EcsPoint3;
  lengthX: number;
  lengthY: number;
  rotationAngle: number;
}

export interface EcsDisplayBoundingBoxXYZ {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface EcsInlineMeshDb {
  vertices: number[];
  /** Face array from legacy THREE JSON-like encoding */
  faces: number[];
}

export interface EcsDisplayGeometryItemDb {
  type: number;
  mesh?: EcsInlineMeshDb;
  color: string;
  opacity: number;
  materialType: number;
}

export interface EcsDisplayValueComponentDataDb {
  geometry: EcsDisplayGeometryItemDb[];
  boundingBox?: EcsDisplayBoundingBoxXYZ;
}

export interface EcsReportComponentData extends EcsEntityMarkerComponentData {
  name: string;
  description?: string;
  createdAt: string;
  lastModified: string;
}


