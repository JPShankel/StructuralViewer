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

export interface HedralDbEntityRow {
  /** Content hash ID (changes when entity content changes) */
  id: string;
  /** Stable logical identity (persists across versions) */
  applicationId: string;
  projectId: string;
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


