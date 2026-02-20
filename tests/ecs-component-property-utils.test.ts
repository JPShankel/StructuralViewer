import { describe, expect, it } from 'vitest';

import { isIsoDateString } from '../src/utils/ecs-component-property-utils';

describe('isIsoDateString', () => {
  it('accepts valid date-only strings', () => {
    expect(isIsoDateString('2024-01-15')).toBe(true);
    expect(isIsoDateString('2024-02-29')).toBe(true); // 2024 is a leap year
    expect(isIsoDateString('2023-12-31')).toBe(true);
  });

  it('accepts valid datetime strings', () => {
    expect(isIsoDateString('2024-01-15T10:30:00Z')).toBe(true);
    expect(isIsoDateString('2024-06-01T00:00:00.000Z')).toBe(true);
  });

  it('rejects out-of-range days that Date would normalize', () => {
    expect(isIsoDateString('2024-02-30')).toBe(false); // Feb 30 doesn't exist
    expect(isIsoDateString('2024-02-31')).toBe(false);
    expect(isIsoDateString('2023-02-29')).toBe(false); // 2023 is not a leap year
    expect(isIsoDateString('2024-04-31')).toBe(false); // April has 30 days
    expect(isIsoDateString('2024-06-31')).toBe(false); // June has 30 days
  });

  it('rejects out-of-range months', () => {
    expect(isIsoDateString('2024-13-01')).toBe(false);
    expect(isIsoDateString('2024-00-01')).toBe(false);
  });

  it('rejects non-date strings', () => {
    expect(isIsoDateString('hello')).toBe(false);
    expect(isIsoDateString('2024')).toBe(false);
    expect(isIsoDateString('not-a-date')).toBe(false);
  });
});
