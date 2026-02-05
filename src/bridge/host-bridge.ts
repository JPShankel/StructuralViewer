export interface HedralPingPayload {
  message: string;
  timestamp?: string;
}

export interface HedralPingResponse {
  message: string;
  timestamp?: string;
}

export interface HedralHydrationRequest {
  dbUrl?: string;
  dbBytes?: Uint8Array;
  dbLabel?: string;
  activeProjectId?: string | null;
}

export interface HedralViewerInput {
  ping: (payload: HedralPingPayload) => Promise<HedralPingResponse>;
  hydrate: (request: HedralHydrationRequest) => Promise<void>;
}

export interface HedralViewerOutput {
  ping: (payload: HedralPingPayload) => Promise<HedralPingResponse>;
}

export interface HedralViewerBridge {
  input: HedralViewerInput | null;
  output: HedralViewerOutput | null;
}

export function createHedralViewerBridge(): HedralViewerBridge {
  return {
    input: null,
    output: null,
  };
}

