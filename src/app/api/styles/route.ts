import { handle, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo';
import { StyleStatusSchema } from '@/types/common';

export const runtime = 'nodejs';

export const GET = handle('styles.list', async (req: Request) => {
  const url = new URL(req.url);
  const rawStatus = url.searchParams.get('status')?.trim();
  const search = url.searchParams.get('search')?.trim() || undefined;
  const rawLimit = Number(url.searchParams.get('limit') ?? '50');
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : 50;

  const status = rawStatus ? StyleStatusSchema.parse(rawStatus) : undefined;
  const items = await getRepo().listStyles({ status, search, limit });
  return ok(items);
});
