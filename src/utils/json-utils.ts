export function safeJsonPretty(raw: string): { pretty: string; parsed: unknown; success: boolean } {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return { parsed, pretty: JSON.stringify(parsed, null, 2), success: true };
  } catch {
    return { parsed: null, pretty: raw, success: false };
  }
}
