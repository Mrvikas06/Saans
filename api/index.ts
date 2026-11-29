import { handle } from 'hono/vercel';
import { createApp } from '../src/api/app';

const app = createApp();

export default handle(app);
