import { createHash } from 'node:crypto';
import type { Context, MiddlewareHandler } from 'hono';

export function getHashedClientKey(c: Context): string {
  const forwarded = c.req.header('x-forwarded-for');
  const rawIp = forwarded ? forwarded.split(',')[0]?.trim() || 'unknown' : 'local-client';
  return createHash('sha256').update(rawIp).digest('hex').slice(0, 16);
}

export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
    private readonly nowFn: () => number = () => Date.now()
  ) {}

  consume(key: string): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const now = this.nowFn();
    const cutoff = now - this.windowMs;
    const timestamps = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);

    if (this.hits.size >= 5000 && !this.hits.has(key)) {
      const oldest = this.hits.keys().next().value;
      if (oldest) this.hits.delete(oldest);
    }

    if (timestamps.length >= this.maxRequests) {
      this.hits.set(key, timestamps);
      const oldestActive = timestamps[0] ?? now;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestActive + this.windowMs - now) / 1000));
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    timestamps.push(now);
    this.hits.set(key, timestamps);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - timestamps.length),
      retryAfterSeconds: 0,
    };
  }
}

export function rateLimitMiddleware(
  maxRequests: number,
  windowMs: number = 60_000,
  scope: string = 'api',
  nowFn?: () => number
): MiddlewareHandler {
  const limiter = new SlidingWindowLimiter(maxRequests, windowMs, nowFn);

  return async (c, next) => {
    const clientKey = `${scope}:${getHashedClientKey(c)}`;
    const result = limiter.consume(clientKey);
    c.header('X-RateLimit-Remaining', String(result.remaining));
    if (!result.allowed) {
      c.header('Retry-After', String(result.retryAfterSeconds));
      return c.json(
        {
          error: 'Rate limit exceeded. Please pause briefly before retrying.',
          retryAfterSeconds: result.retryAfterSeconds,
        },
        429
      );
    }
    await next();
    return undefined;
  };
}
