import { format } from 'date-fns';
import { AppError, fail, handle } from '@/lib/api';
import { getServerEnv } from '@/lib/env';
import { buildCostingWorkbook } from '@/lib/excel-export';
import { slugify } from '@/lib/format';
import { getRepo } from '@/lib/repo';

export const runtime = 'nodejs';
export const maxDuration = 30;

type RouteCtx = { params: Promise<{ id: string }> };

export const GET = handle('styles.costingSheet', async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const repo = getRepo();
  const env = getServerEnv();

  const style = await repo.getStyle(id);
  if (!style) {
    throw new AppError('NOT_FOUND', `Style ${id} not found`);
  }

  if (!style.costingResult || style.costingResult.blocked) {
    return fail(
      'VALIDATION_ERROR',
      `Costing blocked: ${(style.costingResult?.blockers ?? ['No costing result']).join('; ')}`,
      undefined,
      409,
    );
  }

  const buffer = await buildCostingWorkbook(style, env.FACTORY_NAME);
  const fileName = `MerchFlow_${slugify(style.styleNo)}_FOB_${format(
    new Date(),
    'yyyyMMdd',
  )}.xlsx`;

  // Best-effort persist to storage when using Supabase
  if (repo.kind === 'supabase') {
    const storagePath = `${style.id}/${fileName}`;
    try {
      await repo.uploadFile(
        'costing-sheets',
        storagePath,
        new Uint8Array(buffer),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      await repo.updateStyle(style.id, { costingSheetPath: storagePath });
    } catch (err) {
      console.error('[costing-sheet] storage upload failed (continuing download):', err);
    }
  }

  await repo.appendLog({
    styleId: style.id,
    batchId: null,
    eventType: 'costing_exported',
    department: null,
    channel: 'system',
    mode: null,
    recipient: null,
    subject: `Exported ${fileName}`,
    messagePreview: null,
    status: 'info',
    providerMessageId: null,
    errorMessage: null,
    idempotencyKey: null,
    metadata: { fileName, fobPerPc: style.fobPerPc },
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Cache-Control': 'no-store',
    },
  });
});
