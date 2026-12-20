import { handle, ok } from '@/lib/api';
import { round } from '@/lib/numbers';
import { getRepo } from '@/lib/repo';

export const runtime = 'nodejs';

export const GET = handle('dashboard.get', async () => {
  const repo = getRepo();
  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [allStyles, dispatches7d] = await Promise.all([
    repo.listStyles({ limit: 200 }),
    repo.countDispatchesSince(since7d),
  ]);

  const active = allStyles.filter((s) => s.status !== 'archived');
  const fobs = active
    .map((s) => s.fobPerPc)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  const avgFobPerPc =
    fobs.length > 0
      ? round(fobs.reduce((a, b) => a + b, 0) / fobs.length, 4)
      : null;

  const openCriticalGaps = active.reduce((s, item) => s + item.criticalGapCount, 0);

  return ok({
    kpis: {
      totalStyles: active.length,
      avgFobPerPc,
      openCriticalGaps,
      dispatches7d,
    },
    recent: allStyles.slice(0, 8),
  });
});
