import { handle, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo';
import { RateCardPatchSchema } from '@/types/api';

export const runtime = 'nodejs';

type RouteCtx = { params: Promise<{ id: string }> };

export const PATCH = handle('rates.patch', async (req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const patch = RateCardPatchSchema.parse(await req.json());
  const updated = await getRepo().updateRate(id, patch);
  return ok(updated);
});

export const DELETE = handle('rates.delete', async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const updated = await getRepo().deleteRate(id);
  return ok({ id: updated.id, isActive: updated.isActive });
});
