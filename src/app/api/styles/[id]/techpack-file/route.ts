import { AppError, handle } from '@/lib/api';
import { getRepo } from '@/lib/repo';

export const runtime = 'nodejs';

type RouteCtx = { params: Promise<{ id: string }> };

export const GET = handle('styles.techpackFile', async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const repo = getRepo();
  const file = repo.getFileForStyle?.(id);
  if (!file) {
    throw new AppError('NOT_FOUND', 'Tech pack PDF not found in local memory store');
  }

  const body = new Uint8Array(file.bytes);
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline',
      'Cache-Control': 'no-store',
    },
  });
});
