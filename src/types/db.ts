/**
 * SQLite database row shapes for `src/assets/hedral-data.db`.
 */

export interface HedralDbProjectRow {
  id: string;
  name: string;
  description: string | null;
  settingsJson: string;
  thumbnailUrl: string | null;
  projectDetailsJson: string | null;
  hazardDataJson: string | null;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

/** Model row: groups entities within a project (e.g. Structural, Analytical). */
export interface HedralDbModelRow {
  id: string;
  projectId: string;
  name: string;
  type: string;
  description: string | null;
  entityStoreId: string | null;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface HedralDbEntityRow {
  /** Content hash ID (changes when entity content changes) */
  id: string;
  /** Stable logical identity (persists across versions) */
  applicationId: string;
  projectId: string;
  /** Model this entity belongs to (use DEFAULT_MODEL_ID for legacy DBs without model_id) */
  modelId: string;
  /** Optional primary entity type (e.g. Beam, Column, Level) */
  type: string | null;
  /** Serialized entity JSON payload */
  jsonData: string;
  createdAt: string;
  isActive: boolean;
}

export interface HedralDbDataStreamRow {
  id: string;
  streamType: string;
  /** Raw bytes */
  data: Uint8Array;
  metaJson: string;
  sizeBytes: number;
  createdAt: string;
}


