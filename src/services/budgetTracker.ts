import { createHash } from 'node:crypto';

interface DailyBucket {
  dayKey: string;
  spentUsd: number;
  requests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
}

export class DailyBudgetTracker {
  private readonly buckets = new Map<string, DailyBucket>();

  constructor(
    private readonly dailyBudgetUsd: number,
    private readonly dailyMaxRequests: number,
    private readonly nowFn: () => Date = () => new Date()
  ) {}

  private hashActor(rawActorKey: string): string {
    return createHash('sha256').update(rawActorKey).digest('hex').slice(0, 16);
  }

  private getDayKey(): string {
    return this.nowFn().toISOString().slice(0, 10);
  }

  private getBucket(rawActorKey: string): DailyBucket {
    const actor = this.hashActor(rawActorKey);
    const dayKey = this.getDayKey();
    const existing = this.buckets.get(actor);
    if (existing && existing.dayKey === dayKey) {
      return existing;
    }

    // Bound map size to prevent memory exhaustion under abuse.
    if (this.buckets.size >= 5000 && !this.buckets.has(actor)) {
      const oldest = this.buckets.keys().next().value;
      if (oldest) this.buckets.delete(oldest);
    }

    const fresh: DailyBucket = {
      dayKey,
      spentUsd: 0,
      requests: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
    };
    this.buckets.set(actor, fresh);
    return fresh;
  }

  canSpend(rawActorKey: string): {
    allowed: boolean;
    remainingUsd: number;
    remainingRequests: number;
  } {
    const bucket = this.getBucket(rawActorKey);
    const remainingUsd = Math.max(
      0,
      Math.round((this.dailyBudgetUsd - bucket.spentUsd) * 1e6) / 1e6
    );
    const remainingRequests = Math.max(0, this.dailyMaxRequests - bucket.requests);
    return {
      allowed: bucket.spentUsd < this.dailyBudgetUsd && bucket.requests < this.dailyMaxRequests,
      remainingUsd,
      remainingRequests,
    };
  }

  recordUsage(
    rawActorKey: string,
    usage: { estimatedCostUsd: number; inputTokens: number; outputTokens: number }
  ): void {
    const bucket = this.getBucket(rawActorKey);
    bucket.spentUsd += usage.estimatedCostUsd;
    bucket.requests += 1;
    bucket.totalInputTokens += usage.inputTokens;
    bucket.totalOutputTokens += usage.outputTokens;
  }
}
