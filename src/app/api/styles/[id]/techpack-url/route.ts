import { AppError, handle, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo';

export const runtime = 'nodejs';

type RouteCtx = { params: Promise<{ id: string }> };

export const GET = handle('styles.techpackUrl', async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const repo = getRepo();
  const style = await repo.getStyle(id);
  if (!style) {
    throw new AppError('NOT_FOUND', `Style ${id} not found`);
  }

  const expiresInSec = 3600;
  if (!style.techpackPath) {
    return ok({ url: null, expiresInSec });
  }

  const url = await repo.createSignedUrl('techpacks', style.techpackPath, expiresInSec);
  return ok({ url, expiresInSec });
});
