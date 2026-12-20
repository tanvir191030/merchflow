import { format } from 'date-fns';
import { AppError, handle, ok } from '@/lib/api';
import { DEMO_TECHPACK } from '@/lib/demo-data';
import { getCapabilities } from '@/lib/env';
import { slugify } from '@/lib/format';
import { parseTechPack } from '@/lib/gemini-parser';
import { getRepo } from '@/lib/repo';
import { createStyleFromTechPack } from '@/lib/style-pipeline';
import { MAX_PDF_BYTES, ParseJsonRequestSchema } from '@/types/api';

export const runtime = 'nodejs';
export const maxDuration = 60;

function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

export const POST = handle('parse.post', async (req: Request) => {
  const repo = getRepo();
  const caps = getCapabilities();
  const contentType = req.headers.get('content-type') ?? '';

  let bytes: Uint8Array;
  let fileName: string;
  let storagePath: string | null = null;

  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      throw new AppError('INVALID_FILE', 'Missing PDF file in form data');
    }
    if (file.size <= 0) {
      throw new AppError('INVALID_FILE', 'Uploaded file is empty');
    }
    if (file.size > MAX_PDF_BYTES) {
      throw new AppError(
        'PAYLOAD_TOO_LARGE',
        'PDF exceeds the 25 MB limit — compress images in the tech pack and retry.',
      );
    }
    fileName = file.name.slice(0, 200) || 'techpack.pdf';
    bytes = new Uint8Array(await file.arrayBuffer());

    if (!hasPdfMagicBytes(bytes)) {
      throw new AppError(
        'INVALID_FILE',
        'Invalid file — please upload a standard PDF document (%PDF header required).',
      );
    }

    const now = new Date();
    const path = `${format(now, 'yyyy')}/${format(now, 'MM')}/${crypto.randomUUID()}-${slugify(
      fileName.replace(/\.pdf$/i, ''),
    )}.pdf`;
    storagePath = await repo.uploadFile('techpacks', path, bytes, 'application/pdf');
  } else {
    const body = ParseJsonRequestSchema.parse(await req.json());
    fileName = body.fileName;
    storagePath = body.storagePath;

    const downloaded = await repo.downloadFile('techpacks', body.storagePath);
    if (!downloaded || downloaded.byteLength === 0) {
      throw new AppError('INVALID_FILE', 'Uploaded PDF not found or empty in storage');
    }
    if (downloaded.byteLength > MAX_PDF_BYTES) {
      throw new AppError(
        'PAYLOAD_TOO_LARGE',
        'PDF exceeds the 25 MB limit — compress images in the tech pack and retry.',
      );
    }
    if (!hasPdfMagicBytes(downloaded)) {
      throw new AppError(
        'INVALID_FILE',
        'Invalid file — please upload a standard PDF document (%PDF header required).',
      );
    }
    bytes = downloaded;
  }

  let source: 'gemini' | 'demo-fallback' = 'gemini';
  let notice: string | undefined;
  let extractionModel: string | null = null;
  let extractionMs = 0;
  let extracted = DEMO_TECHPACK;

  if (!caps.gemini) {
    source = 'demo-fallback';
    notice = 'Gemini API key not configured — showing demo extraction.';
    extractionModel = 'demo-fallback';
  } else {
    const parsed = await parseTechPack(bytes);
    extracted = parsed.techPack;
    extractionModel = parsed.model;
    extractionMs = parsed.ms;
  }

  const style = await createStyleFromTechPack(extracted, {
    source: 'upload',
    techpackPath: storagePath,
    techpackFileName: fileName,
    extractionModel,
    extractionMs,
  });

  await repo.appendLog({
    styleId: style.id,
    batchId: null,
    eventType: 'style_created',
    department: null,
    channel: 'system',
    mode: null,
    recipient: null,
    subject: `Style ${style.styleNo} created from ${fileName}`,
    messagePreview: null,
    status: 'info',
    providerMessageId: null,
    errorMessage: null,
    idempotencyKey: null,
    metadata: { source, fileName },
  });

  await repo.appendLog({
    styleId: style.id,
    batchId: null,
    eventType: source === 'gemini' ? 'extraction_completed' : 'extraction_fallback',
    department: null,
    channel: 'system',
    mode: null,
    recipient: null,
    subject:
      source === 'gemini'
        ? `Extracted via MerchFlow Vision AI in ${(extractionMs / 1000).toFixed(1)}s`
        : 'Demo fallback extraction applied (Vision AI key missing)',
    messagePreview: null,
    status: 'info',
    providerMessageId: null,
    errorMessage: null,
    idempotencyKey: null,
    metadata: {
      model: extractionModel,
      extractionMs,
      criticalGaps: style.criticalGapCount,
      warningGaps: style.warningGapCount,
    },
  });

  return ok(
    {
      styleId: style.id,
      source,
      extractionMs,
      gapSummary: {
        critical: style.criticalGapCount,
        warning: style.warningGapCount,
      },
      fobPerPc: style.fobPerPc,
      isProvisional: Boolean(style.costingResult?.isProvisional),
    },
    { status: 201, notice },
  );
});
