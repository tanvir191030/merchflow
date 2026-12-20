import { handle, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo';
import { ContactPatchSchema } from '@/types/api';

export const runtime = 'nodejs';

type RouteCtx = { params: Promise<{ id: string }> };

export const PATCH = handle('contacts.patch', async (req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const patch = ContactPatchSchema.parse(await req.json());
  const updated = await getRepo().updateContact(id, patch);
  return ok(updated);
});

export const DELETE = handle('contacts.delete', async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  await getRepo().deleteContact(id);
  return ok({ id });
});
