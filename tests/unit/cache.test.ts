import { describe, expect, it, vi } from 'vitest';
import { InFlightDeduper, TtlCache } from '../../src/services/cache';

describe('TtlCache and InFlightDeduper', () => {
  it('returns fresh values within TTL and surfaces stale entries past TTL', () => {
    let clock = 1000;
    const cache = new TtlCache<string>(500, 3, () => clock);

    cache.set('k1', 'delhi-aqi');
    expect(cache.get('k1')).toBe('delhi-aqi');

    clock = 1400;
    expect(cache.get('k1')).toBe('delhi-aqi');

    clock = 1600;
    expect(cache.get('k1')).toBeUndefined();
    const stale = cache.getWithStale('k1');
    expect(stale).toEqual({ value: 'delhi-aqi', isStale: true, ageMs: 600 });
  });

  it('evicts the oldest entry when reaching max capacity', () => {
    const cache = new TtlCache<number>(1000, 2);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);

    expect(cache.size()).toBe(2);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBe(3);
  });

  it('deduplicates concurrent in-flight promises for the same key', async () => {
    const deduper = new InFlightDeduper();
    const fetcher = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 15));
      return { aqi: 312 };
    });

    const [r1, r2, r3] = await Promise.all([
      deduper.run('delhi', fetcher),
      deduper.run('delhi', fetcher),
      deduper.run('delhi', fetcher),
    ]);

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(r1).toEqual({ aqi: 312 });
    expect(r2).toEqual({ aqi: 312 });
    expect(r3).toEqual({ aqi: 312 });
    expect(deduper.inFlightCount()).toBe(0);
  });
});
