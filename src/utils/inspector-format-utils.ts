export function formatComponentName(componentName: string): string {
  // Use short type name (e.g. BeamComponent) when given a full .NET path
  let base = componentName.includes('.') ? componentName.slice(componentName.lastIndexOf('.') + 1) : componentName;
  let name = base.replace(/Component$/, '').trim();
  if (name === name.toUpperCase() && name.length > 1) {
    const commonSuffixes = ['TAG', 'PARAMETERS', 'HAZARD', 'SETTINGS', 'DEFINITION', 'COMPONENT'];
    for (const suffix of commonSuffixes) {
      if (name.endsWith(suffix) && name.length > suffix.length) {
        const prefix = name.slice(0, -suffix.length);
        name = `${prefix} ${suffix}`;
        break;
      }
    }
    if (name === name.toUpperCase()) {
      name = name.replace(/([A-Z]{3,})([A-Z]{2,})/g, '$1 $2');
    }
    name = name.toLowerCase();
  } else {
    name = name.replace(/([a-z])([A-Z])/g, '$1 $2');
  }
  return name
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
    .trim();
}

export function formatPropertyLabel(key: string): string {
  if (key.startsWith('$')) return '';
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase()).trim();
}

export function formatPropertyValue(value: unknown): string | number {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return value;
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }
  return String(value);
}
