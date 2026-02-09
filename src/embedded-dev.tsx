import React, { useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom/client';
import {
  HedralViewer,
  createHedralViewerBridge,
  type HedralHydrationRequest,
  type HedralPingPayload,
  type HedralPingResponse,
} from './index';

function EmbeddedHostDev() {
  const bridge = useMemo(() => createHedralViewerBridge(), []);
  const [isReady, setIsReady] = useState(false);
  const [lastHydrateAt, setLastHydrateAt] = useState<string | null>(null);

  useEffect(() => {
    bridge.output = {
      ping: async (payload: HedralPingPayload): Promise<HedralPingResponse> => ({
        message: `host:${payload.message}`,
        timestamp: new Date().toISOString(),
      }),
      ready: () => {
        setIsReady(true);
      },
    };

    return () => {
      bridge.output = null;
    };
  }, [bridge]);

  const requestHydration = () => {
    const request: HedralHydrationRequest = {};
    void bridge.input?.hydrate(request);
    setLastHydrateAt(new Date().toISOString());
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button type="button" onClick={requestHydration} disabled={!isReady}>
          Hydrate embedded viewer
        </button>
        <span>ready: {isReady ? 'yes' : 'no'}</span>
        <span>last hydrate: {lastHydrateAt ?? 'never'}</span>
      </div>
      <div style={{ flex: 1, minHeight: 0, border: '1px solid #1f2937' }}>
        <HedralViewer mode="embedded" bridge={bridge} autoHydrate={false} />
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <EmbeddedHostDev />
  </React.StrictMode>
);
