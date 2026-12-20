import { AppError, handle, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo';

export const runtime = 'nodejs';

type RouteCtx = { params: Promise<{ id: string }> };

export const GET = handle('styles.logs', async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const repo = getRepo();
  const style = await repo.getStyle(id);
  if (!style) {
    throw new AppError('NOT_FOUND', `Style ${id} not found`);
  }

  const logs = await repo.listLogs(id);
  return ok(logs);
});
