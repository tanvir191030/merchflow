import { AppError, handle, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo';
import { recomputeAndSave } from '@/lib/style-pipeline';
import { StylePatchSchema } from '@/types/api';

export const runtime = 'nodejs';

type RouteCtx = { params: Promise<{ id: string }> };

export const GET = handle('styles.get', async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const style = await getRepo().getStyle(id);
  if (!style) {
    throw new AppError('NOT_FOUND', `Style ${id} not found`);
  }
  return ok(style);
});

export const PATCH = handle('styles.patch', async (req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const patch = StylePatchSchema.parse(await req.json());
  const style = await getRepo().getStyle(id);
  if (!style) {
    throw new AppError('NOT_FOUND', `Style ${id} not found`);
  }

  const updated = await recomputeAndSave(style, patch);
  return ok(updated);
});

export const DELETE = handle('styles.delete', async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const repo = getRepo();
  const style = await repo.getStyle(id);
  if (!style) {
    throw new AppError('NOT_FOUND', `Style ${id} not found`);
  }

  await repo.deleteStyle(id);

  // Best-effort cleanup of storage files
  if (style.techpackPath) {
    repo.deleteFile('techpacks', style.techpackPath).catch((err) => {
      console.error('[styles.delete] techpack file cleanup error:', err);
    });
  }
  if (style.costingSheetPath) {
    repo.deleteFile('costing-sheets', style.costingSheetPath).catch((err) => {
      console.error('[styles.delete] costing sheet cleanup error:', err);
    });
  }

  return ok({ id });
});
