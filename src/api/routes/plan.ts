import { Hono } from 'hono';
import type { DailyPlanPipeline } from '../../ai/planPipeline';
import { PlanRequestSchema } from '../../domain/schemas';
import type { AqiService } from '../../services/aqi/aqiService';
import { getHashedClientKey } from '../middleware/rateLimit';

export function createPlanRouter(aqiService: AqiService, planPipeline: DailyPlanPipeline): Hono {
  const router = new Hono();

  router.post('/plan', async (c) => {
    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      return c.json({ error: 'Invalid JSON request body' }, 400);
    }

    const parsed = PlanRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        {
          error: 'Invalid household profile or request payload',
          issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
        },
        400
      );
    }

    const { profile } = parsed.data;
    const aqiSnapshot = parsed.data.aqiSnapshot ?? (await aqiService.getSnapshot(profile.location));
    const actorKey = getHashedClientKey(c);
    const plan = await planPipeline.generatePlan(profile, aqiSnapshot, actorKey);

    return c.json({ aqi: aqiSnapshot, plan }, 200);
  });

  return router;
}
