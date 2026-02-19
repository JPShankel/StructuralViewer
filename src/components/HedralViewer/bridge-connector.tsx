import { useEffect } from 'react';
import { useEcsApi } from '@/contexts/ECSContext';
import { useSelectionApi } from '@/stores/selection-store';
import type {
  HedralHydrationRequest,
  HedralPingPayload,
  HedralPingResponse,
  HedralViewerBridge,
  HedralViewerReadyPayload,
  HedralViewerInput,
} from '@/bridge/host-bridge';

function defaultPing(payload: HedralPingPayload): HedralPingResponse {
  return {
    message: `viewer:${payload.message}`,
    timestamp: new Date().toISOString(),
  };
}

function createReadyPayload(): HedralViewerReadyPayload {
  return { timestamp: new Date().toISOString() };
}

async function hydrateFromRequest(
  request: HedralHydrationRequest,
  hydrateFromAssetDb: (opts?: { dbUrl?: string; activeProjectId?: string | null }) => Promise<void>,
  hydrateFromBytes: (bytes: Uint8Array, opts?: { dbLabel?: string; activeProjectId?: string | null }) => Promise<void>,
  hydrateFromEntities: (
    entities: Array<{ applicationId: string; jsonData: string; projectId: string; type?: string | null }>,
    activeProjectId: string,
    projectName?: string
  ) => Promise<void>
) {
  const entityCount = request.entities?.length ?? 0;
  const hasEntities = entityCount > 0 && !!request.activeProjectId;
  console.log('[Viewer2 BridgeConnector] hydrate called:', {
    path: hasEntities ? 'entities' : request.dbBytes ? 'dbBytes' : 'assetDb',
    entityCount,
    activeProjectId: request.activeProjectId ?? null,
    dbBytesLength: request.dbBytes?.length ?? null,
    dbUrl: request.dbUrl ?? null,
  });

  if (hasEntities) {
    console.log('[Viewer2 BridgeConnector] Hydrating from entities');
    await hydrateFromEntities(request.entities!, request.activeProjectId!, request.projectName);
    return;
  }

  if (request.dbBytes) {
    await hydrateFromBytes(request.dbBytes, {
      dbLabel: request.dbLabel,
      activeProjectId: request.activeProjectId ?? null,
    });
    return;
  }

  await hydrateFromAssetDb({
    dbUrl: request.dbUrl,
    activeProjectId: request.activeProjectId ?? null,
  });
}

export function BridgeConnector({ bridge }: { bridge?: HedralViewerBridge }) {
  const ecsApi = useEcsApi();
  const selectionApi = useSelectionApi();

  useEffect(() => {
    if (!bridge) return;

    const input: HedralViewerInput = {
      ping: async (payload) => {
        const output = bridge.output;
        if (output?.ping) {
          return await output.ping(payload);
        }
        return defaultPing(payload);
      },
      hydrate: async (request) => {
        console.log('[Viewer2 BridgeConnector] hydrate() called, entityCount:', request.entities?.length ?? 0);
        const ecs = ecsApi.getState();
        await hydrateFromRequest(request, ecs.hydrateFromAssetDb, ecs.hydrateFromBytes, ecs.hydrateFromEntities);
      },
      setSelectedEntity: (applicationId: string) => {
        selectionApi.getState().setSelected({ applicationId, meshKey: applicationId });
      },
    };

    bridge.input = input;
    console.log('[Viewer2 BridgeConnector] bridge.input set, has output.ready:', !!bridge.output?.ready);
    if (bridge.output?.ready) {
      console.log('[Viewer2 BridgeConnector] Calling host ready()');
      void bridge.output.ready(createReadyPayload());
    }
    return () => {
      if (bridge.input === input) {
        bridge.input = null;
      }
    };
  }, [bridge, ecsApi, selectionApi]);

  return null;
}

