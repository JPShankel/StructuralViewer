import initSqlJs, { type Database } from 'sql.js';
// Vite will bundle the WASM as an asset; we just need the URL at runtime.
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';

import type { HedralDbEntityRow, HedralDbProjectRow } from '@/types/db';

let sqlInitPromise: Promise<Awaited<ReturnType<typeof initSqlJs>>> | null = null;

async function getSql() {
  if (!sqlInitPromise) {
    sqlInitPromise = initSqlJs({
      locateFile: () => wasmUrl,
    });
  }
  return sqlInitPromise;
}

async function fetchDbBytes(dbUrl: string): Promise<Uint8Array> {
  const res = await fetch(dbUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch sqlite db (${res.status}): ${dbUrl}`);
  }
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

export async function openSqliteDbFromUrl(dbUrl: string): Promise<Database> {
  const SQL = await getSql();
  const bytes = await fetchDbBytes(dbUrl);
  return new SQL.Database(bytes);
}

export async function openSqliteDbFromBytes(bytes: Uint8Array): Promise<Database> {
  const SQL = await getSql();
  return new SQL.Database(bytes);
}

function execAll(db: Database, sql: string, params: Array<string | number | null> = []): any[] {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const out: any[] = [];
    while (stmt.step()) {
      out.push(stmt.getAsObject());
    }
    return out;
  } finally {
    stmt.free();
  }
}

export function queryProjects(db: Database): HedralDbProjectRow[] {
  const rows = execAll(
    db,
    `
      SELECT
        id,
        name,
        description,
        settings_json as settingsJson,
        thumbnail_url as thumbnailUrl,
        project_details_json as projectDetailsJson,
        hazard_data_json as hazardDataJson,
        created_at as createdAt,
        updated_at as updatedAt,
        is_deleted as isDeleted
      FROM Projects
      ORDER BY updated_at DESC
    `
  );

  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    description: r.description == null ? null : String(r.description),
    settingsJson: r.settingsJson == null ? '{}' : String(r.settingsJson),
    thumbnailUrl: r.thumbnailUrl == null ? null : String(r.thumbnailUrl),
    projectDetailsJson: r.projectDetailsJson == null ? null : String(r.projectDetailsJson),
    hazardDataJson: r.hazardDataJson == null ? null : String(r.hazardDataJson),
    createdAt: String(r.createdAt),
    updatedAt: String(r.updatedAt),
    isDeleted: Number(r.isDeleted) !== 0,
  }));
}

export function queryEntitiesByProjectId(db: Database, projectId: string): HedralDbEntityRow[] {
  const rows = execAll(
    db,
    `
      SELECT
        id,
        application_id as applicationId,
        project_id as projectId,
        type,
        json_data as jsonData,
        created_at as createdAt,
        is_active as isActive
      FROM Entities
      WHERE project_id = ? AND is_active = 1
    `,
    [projectId]
  );

  return rows.map((r) => ({
    id: String(r.id),
    applicationId: String(r.applicationId),
    projectId: String(r.projectId),
    type: r.type == null ? null : String(r.type),
    jsonData: String(r.jsonData),
    createdAt: String(r.createdAt),
    isActive: Number(r.isActive) !== 0,
  }));
}


