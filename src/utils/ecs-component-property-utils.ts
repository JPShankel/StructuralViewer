import { validate as isUuid } from 'uuid';

export function isIsoDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return false;
  const date = new Date(value);
  if (isNaN(date.getTime())) return false;
  if (value.includes('T') && !/T\d{2}:\d{2}:\d{2}/.test(value)) return false;

  // Validate the date portion was not normalized by the Date constructor.
  // new Date() silently rolls over invalid dates (e.g. Feb 30 → Mar 1).
  const [yearStr, monthStr, dayStr] = value.slice(0, 10).split('-');
  if (
    date.getUTCFullYear() !== Number(yearStr) ||
    date.getUTCMonth() + 1 !== Number(monthStr) ||
    date.getUTCDate() !== Number(dayStr)
  ) {
    return false;
  }

  return true;
}

/** Simple "X ago" relative time; avoids date-fns dependency. */
export function formatDistanceToNow(date: Date, options?: { addSuffix?: boolean }): string {
  const now = Date.now();
  const diffMs = now - date.getTime();
  const absSec = Math.floor(Math.abs(diffMs) / 1000);
  const absMin = Math.floor(absSec / 60);
  const absHour = Math.floor(absMin / 60);
  const absDay = Math.floor(absHour / 24);
  let label: string;
  if (absSec < 60) label = 'less than a minute';
  else if (absMin < 60) label = absMin === 1 ? '1 minute' : `${absMin} minutes`;
  else if (absHour < 24) label = absHour === 1 ? '1 hour' : `${absHour} hours`;
  else if (absDay < 30) label = absDay === 1 ? '1 day' : `${absDay} days`;
  else label = 'over a month';
  return options?.addSuffix !== false ? (diffMs >= 0 ? `${label} ago` : `in ${label}`) : label;
}

export function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{3}$|^#[0-9a-f]{6}$/i.test(value);
}

export function shouldAutoExpandUuid(label: string): boolean {
  const l = label.trim().toLowerCase();
  return (
    l === 'profile entity id' ||
    l.endsWith(' profile entity id') ||
    l === 'material entity id' ||
    l.endsWith(' material entity id')
  );
}

export function isReferenceOnlyComponent(entries: [string, unknown][]): boolean {
  if (entries.length !== 1) return false;
  const [key, value] = entries[0];
  const normalized = key.replace(/\s/g, '');
  if (!/entityid$/i.test(normalized)) return false;
  if (typeof value !== 'string') return false;
  return isUuid(value);
}
