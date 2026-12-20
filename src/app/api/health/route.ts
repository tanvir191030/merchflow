import { handle, ok } from '@/lib/api';
import { getCapabilities, getServerEnv } from '@/lib/env';

export const runtime = 'nodejs';

export const GET = handle('health.get', async () => {
  const capabilities = getCapabilities();
  const env = getServerEnv();
  const dispatchDefaultMode = capabilities.liveDispatchAvailable
    ? env.DISPATCH_DEFAULT_MODE
    : 'simulation';

  return ok({
    capabilities,
    dispatchDefaultMode,
    model: env.GEMINI_MODEL,
    backupReady: Boolean(env.OPENROUTER_API_KEY),
    backupModel: env.OPENROUTER_API_KEY ? env.OPENROUTER_MODEL : null,
    version: '1.0.0',
  });
});
