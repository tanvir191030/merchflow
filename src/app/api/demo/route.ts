import { handle, ok } from '@/lib/api';
import { DEMO_TECHPACK, DEMO_TECHPACK_FILENAME } from '@/lib/demo-data';
import { getRepo } from '@/lib/repo';
import { createStyleFromTechPack } from '@/lib/style-pipeline';

export const runtime = 'nodejs';

export const POST = handle('demo.post', async () => {
  const repo = getRepo();
  const style = await createStyleFromTechPack(structuredClone(DEMO_TECHPACK), {
    source: 'demo',
    techpackPath: null,
    techpackFileName: DEMO_TECHPACK_FILENAME,
    extractionModel: 'demo-fixture',
    extractionMs: 0,
  });

  await repo.appendLog({
    styleId: style.id,
    batchId: null,
    eventType: 'style_created',
    department: null,
    channel: 'system',
    mode: null,
    recipient: null,
    subject: `Demo style ${style.styleNo} initialized`,
    messagePreview: null,
    status: 'info',
    providerMessageId: null,
    errorMessage: null,
    idempotencyKey: null,
    metadata: {
      source: 'demo',
      criticalGaps: style.criticalGapCount,
      warningGaps: style.warningGapCount,
      fobPerPc: style.fobPerPc,
    },
  });

  return ok({ styleId: style.id }, { status: 201 });
});
