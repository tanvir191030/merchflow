import { handle, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo';
import { ContactInputSchema } from '@/types/db';

export const runtime = 'nodejs';

export const GET = handle('contacts.list', async (req: Request) => {
  const url = new URL(req.url);
  const activeOnly = url.searchParams.get('activeOnly') === 'true';
  const contacts = await getRepo().listContacts({ activeOnly });
  return ok(contacts);
});

export const POST = handle('contacts.create', async (req: Request) => {
  const body = ContactInputSchema.parse(await req.json());
  const created = await getRepo().createContact(body);
  return ok(created, { status: 201 });
});
