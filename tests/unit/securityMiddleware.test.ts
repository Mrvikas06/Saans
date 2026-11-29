import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import {
  STRICT_CSP,
  corsAllowlistMiddleware,
  securityHeadersMiddleware,
} from '../../src/api/middleware/security';

describe('security headers and CORS allowlist middleware', () => {
  it('sets strict CSP without unsafe-inline or unsafe-eval and protective headers', async () => {
    const app = new Hono();
    app.use('*', securityHeadersMiddleware(true));
    app.get('/ping', (c) => c.json({ ok: true }));

    const res = await app.request('/ping');
    expect(res.status).toBe(200);
    const csp = res.headers.get('Content-Security-Policy');
    expect(csp).toBe(STRICT_CSP);
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Strict-Transport-Security')).toContain('max-age=31536000');
  });

  it('allows configured origins and rejects disallowed CORS preflights', async () => {
    const app = new Hono();
    app.use('*', corsAllowlistMiddleware(['http://localhost:5173']));
    app.get('/api/test', (c) => c.json({ ok: true }));

    const allowed = await app.request('/api/test', {
      headers: { Origin: 'http://localhost:5173' },
    });
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');

    const disallowed = await app.request('/api/test', {
      headers: { Origin: 'https://evil.example' },
    });
    expect(disallowed.headers.get('Access-Control-Allow-Origin')).toBeNull();

    const preflightBlocked = await app.request('/api/test', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example' },
    });
    expect(preflightBlocked.status).toBe(403);
  });
});
