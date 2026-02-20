export interface HedralPingPayload {
  message: string;
  timestamp?: string;
}

export interface HedralPingResponse {
  message: string;
  timestamp?: string;
}

export interface HedralViewerReadyPayload {
  timestamp?: string;
}

/** Minimal entity payload for host-driven hydration (same geometry source as viewer1) */
export interface HedralHydrationEntityPayload {
  applicationId: string;
  jsonData: string;
  projectId: string;
  type?: string | null;
}

export interface HedralHydrationRequest {
  dbUrl?: string;
  dbBytes?: Uint8Array;
  dbLabel?: string;
  activeProjectId?: string | null;
  /** When set, hydrate geometry from these entities (e.g. same list sent to viewer1) */
  entities?: HedralHydrationEntityPayload[];
  projectName?: string;
}

export interface HedralViewerInput {
  ping: (payload: HedralPingPayload) => Promise<HedralPingResponse>;
  hydrate: (request: HedralHydrationRequest) => Promise<void>;
  /** Set the selected entity in the right sidebar inspector by applicationId. Call from host so the web view shows the selection. */
  setSelectedEntity?: (applicationId: string) => void;
}

export interface HedralViewerOutput {
  ping: (payload: HedralPingPayload) => Promise<HedralPingResponse>;
  ready?: (payload: HedralViewerReadyPayload) => void | Promise<void>;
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

