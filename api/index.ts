import { getRequestListener } from '@hono/node-server';
import { createApp } from '../src/api/app';

const app = createApp();

export default getRequestListener(app.fetch);
