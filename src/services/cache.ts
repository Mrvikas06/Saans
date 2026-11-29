interface CacheEntry<T> {
  value: T;
  createdAtMs: number;
  expiresAtMs: number;
}

export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly defaultTtlMs: number,
    private readonly maxEntries: number = 500,
    private readonly nowFn: () => number = () => Date.now()
  ) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (this.nowFn() > entry.expiresAtMs) {
      return undefined;
    }
    return entry.value;
  }

  getWithStale(key: string): { value: T; isStale: boolean; ageMs: number } | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    const now = this.nowFn();
    return {
      value: entry.value,
      isStale: now > entry.expiresAtMs,
      ageMs: Math.max(0, now - entry.createdAtMs),
    };
  }

  set(key: string, value: T, ttlMs: number = this.defaultTtlMs): void {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    const now = this.nowFn();
    this.store.set(key, {
      value,
      createdAtMs: now,
      expiresAtMs: now + ttlMs,
    });
  }

  clear(): void {
    this.store.clear();
  }

  size(): number {
    return this.store.size;
  }
}

export class InFlightDeduper {
  private readonly pending = new Map<string, Promise<unknown>>();

  async run<T>(key: string, factory: () => Promise<T>): Promise<T> {
    const existing = this.pending.get(key) as Promise<T> | undefined;
    if (existing) {
      return existing;
    }

    const promise = factory().finally(() => {
      this.pending.delete(key);
    });
    this.pending.set(key, promise);
    return promise;
  }

  inFlightCount(): number {
    return this.pending.size;
  }
}
