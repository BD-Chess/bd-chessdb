import { getStore } from '@netlify/blobs';
import { verifyOwner } from './lib/mdlxdcc-guide/access.mjs';
import { createLocalAiMirror, DEFAULT_DAILY_LIMIT } from './lib/local-ai-mirror.mjs';

const READ_TOKEN_SHA256 = 'ef37e8a30bb688a10e8da37af78e737f6df8da6d3a79dc5f5921f4f8e12cfb4e';

export default async (req, context) => createLocalAiMirror({
  store: getStore({ name: 'local-ai-mirror-v1', consistency: 'strong' }),
  verifyOwner,
  readTokenSha256: Netlify.env.get('DEMO_ACCESS_READ_TOKEN_SHA256') || READ_TOKEN_SHA256,
  dailyLimit: Number(Netlify.env.get('LOCAL_AI_MIRROR_DAILY_LIMIT')) || DEFAULT_DAILY_LIMIT,
})(req, context);

export const config = {
  path: '/api/local-ai-mirror',
  method: ['GET', 'POST'],
  rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
