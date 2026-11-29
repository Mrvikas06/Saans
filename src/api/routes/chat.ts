import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import type { GroundedChatPipeline } from '../../ai/chatPipeline';
import { ChatRequestSchema } from '../../domain/schemas';
import { getHashedClientKey } from '../middleware/rateLimit';

export function createChatRouter(chatPipeline: GroundedChatPipeline): Hono {
  const router = new Hono();

  router.post('/chat', async (c) => {
    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      return c.json({ error: 'Invalid JSON request body' }, 400);
    }

    const parsed = ChatRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        {
          error: 'Invalid chat request payload',
          issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
        },
        400
      );
    }

    const actorKey = getHashedClientKey(c);
    const wantsStream = c.req.query('stream') !== 'false';
    c.header('Cache-Control', 'no-store');

    if (!wantsStream) {
      const result = await chatPipeline.answer(parsed.data, actorKey);
      return c.json(result, 200);
    }

    return streamSSE(c, async (stream) => {
      const result = await chatPipeline.streamAnswer(parsed.data, actorKey, (token) => {
        void stream.writeSSE({
          event: 'token',
          data: JSON.stringify({ text: token }),
        });
      });

      await stream.writeSSE({
        event: 'done',
        data: JSON.stringify(result),
      });
    });
  });

  return router;
}
