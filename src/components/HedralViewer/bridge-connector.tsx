import { useEffect } from 'react';
import { useEcsApi } from '@/contexts/ECSContext';
import type {
  HedralHydrationRequest,
  HedralPingPayload,
  HedralPingResponse,
  HedralViewerBridge,
  HedralViewerInput,
} from '@/bridge/host-bridge';

function defaultPing(payload: HedralPingPayload): HedralPingResponse {
  return {
    message: `viewer:${payload.message}`,
    timestamp: new Date().toISOString(),
  };
}

async function hydrateFromRequest(
  request: HedralHydrationRequest,
  hydrateFromAssetDb: (opts?: { dbUrl?: string; activeProjectId?: string | null }) => Promise<void>,
  hydrateFromBytes: (bytes: Uint8Array, opts?: { dbLabel?: string; activeProjectId?: string | null }) => Promise<void>
) {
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
        const ecs = ecsApi.getState();
        await hydrateFromRequest(request, ecs.hydrateFromAssetDb, ecs.hydrateFromBytes);
      },
    };

    bridge.input = input;
    return () => {
      if (bridge.input === input) {
        bridge.input = null;
      }
    };
  }, [bridge, ecsApi]);

  return null;
}

