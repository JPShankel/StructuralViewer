import { buildBucketsFromEcs } from './ecs-mesh-builder';
import type { BuildCacheEntry, Disposables } from './types';

// Global cache for expensive ECS mesh builds.
// acquire/release uses ref counting.
// Eviction is delayed to avoid rebuild thrash during quick remounts.
const buildCache = new Map<string, BuildCacheEntry>();
const pendingEvictions = new Map<string, ReturnType<typeof setTimeout>>();
const entitiesObjectIds = new WeakMap<object, number>();
let nextEntitiesObjectId = 1;
const EVICT_GRACE_MS = 2000;

function disposeDisposables(disposables: Disposables) {
  for (const g of disposables.geometries) g.dispose();
  for (const m of disposables.materials) m.dispose();
}

function getEntitiesObjectId(entitiesByApplicationId: Record<string, unknown>) {
  // Cache keying is based on object identity, not deep content.
  const keyObj = entitiesByApplicationId as object;
  const cached = entitiesObjectIds.get(keyObj);
  if (cached != null) return cached;
  const next = nextEntitiesObjectId++;
  entitiesObjectIds.set(keyObj, next);
  return next;
}

function computeBuildCacheKey(
  entitiesByApplicationId: Record<string, unknown>,
  physicalEnabled: boolean,
  analyticalEnabled: boolean,
) {
  const entitiesObjectId = getEntitiesObjectId(entitiesByApplicationId);
  return `entities:${entitiesObjectId}|phys:${physicalEnabled ? 1 : 0}|anal:${analyticalEnabled ? 1 : 0}`;
}

export function acquireEcsMeshBuild(
  entitiesByApplicationId: Record<string, { jsonData: string }>,
  physicalEnabled: boolean,
  analyticalEnabled: boolean,
) {
  const key = computeBuildCacheKey(entitiesByApplicationId, physicalEnabled, analyticalEnabled);
  // If this key was scheduled for eviction, cancel it because we need it again.
  const pendingEviction = pendingEvictions.get(key);
  if (pendingEviction) {
    clearTimeout(pendingEviction);
    pendingEvictions.delete(key);
  }

  const cached = buildCache.get(key);
  if (cached) {
    cached.refCount += 1;
    return cached;
  }

  const built = buildBucketsFromEcs(entitiesByApplicationId, physicalEnabled, analyticalEnabled);
  const entry: BuildCacheEntry = { key, ...built, refCount: 1 };
  buildCache.set(key, entry);
  return entry;
}

export function releaseEcsMeshBuild(entry: BuildCacheEntry | null) {
  if (!entry) return;
  const cached = buildCache.get(entry.key);
  if (!cached) return;
  cached.refCount -= 1;
  if (cached.refCount > 0) return;
  if (pendingEvictions.has(entry.key)) return;

  // Delay cleanup so quick unmount/remount cycles can reuse the same build.
  const timer = setTimeout(() => {
    pendingEvictions.delete(entry.key);
    const stillCached = buildCache.get(entry.key);
    if (!stillCached) return;
    if (stillCached.refCount > 0) return;
    buildCache.delete(entry.key);
    disposeDisposables(stillCached.disposables);
  }, EVICT_GRACE_MS);
  pendingEvictions.set(entry.key, timer);
}
