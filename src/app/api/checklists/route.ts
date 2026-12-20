import { handle, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo';

export const runtime = 'nodejs';

export const GET = handle('checklists.get', async () => {
  const checklist = await getRepo().listChecklist();
  return ok(checklist);
});
