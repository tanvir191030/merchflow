import { handle, ok } from '@/lib/api';
import { dispatchDepartment } from '@/lib/dispatch';
import { DispatchRequestSchema } from '@/types/department';

export const runtime = 'nodejs';
export const maxDuration = 30;

type RouteCtx = { params: Promise<{ id: string }> };

export const POST = handle('styles.dispatch', async (req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const body = DispatchRequestSchema.parse(await req.json());
  const result = await dispatchDepartment(id, body);
  return ok(result);
});
