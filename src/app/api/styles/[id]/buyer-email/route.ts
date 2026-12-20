import { AppError, handle, ok } from '@/lib/api';
import { buildBuyerEmail } from '@/lib/buyer-email';
import { getCapabilities, getServerEnv } from '@/lib/env';
import { applyOverrides } from '@/lib/gap-radar';
import { polishBuyerEmail } from '@/lib/gemini-parser';
import { getRepo } from '@/lib/repo';
import { BuyerEmailRequestSchema } from '@/types/api';

export const runtime = 'nodejs';

type RouteCtx = { params: Promise<{ id: string }> };

export const POST = handle('styles.buyerEmail', async (req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const rawBody = await req.json().catch(() => ({}));
  const body = BuyerEmailRequestSchema.parse(rawBody);

  const repo = getRepo();
  const env = getServerEnv();
  const caps = getCapabilities();

  const style = await repo.getStyle(id);
  if (!style) {
    throw new AppError('NOT_FOUND', `Style ${id} not found`);
  }

  const contacts = await repo.listContacts({ activeOnly: true });
  const buyerContact = contacts.find(
    (c) => c.department === 'buyer_clarification' && c.isActive,
  );
  const [effectiveTp] = applyOverrides(style.extractedData, style.missingFields);

  const deterministic = buildBuyerEmail({
    techPack: effectiveTp,
    missingFields: style.missingFields,
    factoryName: env.FACTORY_NAME,
    buyerContactName: buyerContact?.contactName,
  });

  let subject = deterministic.subject;
  let bodyText = deterministic.bodyText;
  let polished = false;
  let notice: string | undefined;

  if (body.polish) {
    if (!caps.gemini) {
      notice = 'AI polish unavailable — Gemini key not configured';
    } else {
      const requiredLabels = style.missingFields
        .filter((f) => f.status === 'open' && f.includeInBuyerEmail)
        .map((f) => f.label);
      const res = await polishBuyerEmail({
        subject,
        bodyText,
        requiredLabels,
      });
      subject = res.subject;
      bodyText = res.bodyText;
      polished = res.polished;
    }
  }

  await repo.updateStyle(id, {
    buyerEmail: {
      subject,
      bodyText,
      edited: polished,
    },
  });

  await repo.appendLog({
    styleId: id,
    batchId: null,
    eventType: 'buyer_email_drafted',
    department: 'buyer_clarification',
    channel: 'system',
    mode: null,
    recipient: buyerContact?.email ?? null,
    subject,
    messagePreview: bodyText.slice(0, 280),
    status: 'info',
    providerMessageId: null,
    errorMessage: null,
    idempotencyKey: null,
    metadata: { polished },
  });

  return ok({ subject, bodyText, polished }, { notice });
});
