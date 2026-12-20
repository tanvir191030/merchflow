import { format } from 'date-fns';
import { AppError, handle, ok } from '@/lib/api';
import { slugify } from '@/lib/format';
import { getRepo } from '@/lib/repo';
import { MAX_PDF_BYTES, UploadSignRequestSchema } from '@/types/api';

export const runtime = 'nodejs';

export const POST = handle('upload.sign', async (req: Request) => {
  const body = UploadSignRequestSchema.parse(await req.json());
  if (body.sizeBytes > MAX_PDF_BYTES) {
    throw new AppError(
      'PAYLOAD_TOO_LARGE',
      'PDF exceeds the 25 MB limit — compress images in the tech pack and retry.',
    );
  }

  const repo = getRepo();
  if (repo.kind === 'memory') {
    return ok({ mode: 'local' as const });
  }

  const now = new Date();
  const yyyy = format(now, 'yyyy');
  const mm = format(now, 'MM');
  const baseName = body.fileName.replace(/\.pdf$/i, '');
  const path = `${yyyy}/${mm}/${crypto.randomUUID()}-${slugify(baseName)}.pdf`;

  const signed = await repo.createSignedUploadUrl('techpacks', path);
  if (!signed) {
    return ok({ mode: 'local' as const });
  }

  return ok({
    mode: 'supabase' as const,
    path: signed.path,
    token: signed.token,
    signedUrl: signed.signedUrl,
  });
});
