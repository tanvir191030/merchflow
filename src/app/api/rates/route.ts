import { handle, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo';
import { RateCardInputSchema } from '@/types/db';

export const runtime = 'nodejs';

export const GET = handle('rates.list', async (req: Request) => {
  const url = new URL(req.url);
  const activeOnly = url.searchParams.get('activeOnly') === 'true';
  const rates = await getRepo().listRates({ activeOnly });
  return ok(rates);
});

export const POST = handle('rates.create', async (req: Request) => {
  const body = RateCardInputSchema.parse(await req.json());
  const created = await getRepo().createRate(body);
  return ok(created, { status: 201 });
});
