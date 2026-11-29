import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { SlidingWindowLimiter, rateLimitMiddleware } from '../../src/api/middleware/rateLimit';

describe('SlidingWindowLimiter and rate limit middleware', () => {
  it('blocks requests past threshold and resets after window slides', () => {
    let clock = 1000;
    const limiter = new SlidingWindowLimiter(2, 10_000, () => clock);

    expect(limiter.consume('k1').allowed).toBe(true);
    expect(limiter.consume('k1').remaining).toBe(0);
    const blocked = limiter.consume('k1');
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(10);

    clock = 11_500;
    expect(limiter.consume('k1').allowed).toBe(true);
  });

  it('returns HTTP 429 with Retry-After header from Hono middleware', async () => {
    const app = new Hono();
    app.use('*', rateLimitMiddleware(2, 60_000, 'chat'));
    app.get('/chat', (c) => c.json({ ok: true }));

    expect((await app.request('/chat')).status).toBe(200);
    expect((await app.request('/chat')).status).toBe(200);
    const res3 = await app.request('/chat');
    expect(res3.status).toBe(429);
    expect(res3.headers.get('Retry-After')).toBeTruthy();
  });
});
