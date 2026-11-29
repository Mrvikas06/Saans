import { describe, expect, it } from 'vitest';
import { DailyBudgetTracker } from '../../src/services/budgetTracker';

describe('DailyBudgetTracker', () => {
  it('enforces daily USD budget and request caps and resets at UTC midnight', () => {
    let clock = new Date('2026-11-29T10:00:00Z');
    const tracker = new DailyBudgetTracker(0.05, 3, () => clock);

    expect(tracker.canSpend('user-1').allowed).toBe(true);
    tracker.recordUsage('user-1', { estimatedCostUsd: 0.03, inputTokens: 100, outputTokens: 100 });
    expect(tracker.canSpend('user-1').allowed).toBe(true);
    tracker.recordUsage('user-1', { estimatedCostUsd: 0.025, inputTokens: 100, outputTokens: 100 });
    expect(tracker.canSpend('user-1').allowed).toBe(false);

    // Resets next UTC day
    clock = new Date('2026-11-30T00:05:00Z');
    expect(tracker.canSpend('user-1').allowed).toBe(true);
  });

  it('enforces request cap even when cost per call is tiny', () => {
    const tracker = new DailyBudgetTracker(1.0, 2);
    tracker.recordUsage('user-2', { estimatedCostUsd: 0.001, inputTokens: 50, outputTokens: 20 });
    tracker.recordUsage('user-2', { estimatedCostUsd: 0.001, inputTokens: 50, outputTokens: 20 });
    expect(tracker.canSpend('user-2').allowed).toBe(false);
    expect(tracker.canSpend('user-2').remainingRequests).toBe(0);
  });
});
