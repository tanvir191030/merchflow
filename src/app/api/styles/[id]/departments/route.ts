import { AppError, handle, ok } from '@/lib/api';
import { buildBuyerEmail } from '@/lib/buyer-email';
import { buildCostingInput } from '@/lib/costing-input-builder';
import { buildDepartmentPayloads } from '@/lib/department-splitter';
import { getServerEnv } from '@/lib/env';
import { applyOverrides } from '@/lib/gap-radar';
import { computeCosting } from '@/lib/merchandising-math';
import { getRepo } from '@/lib/repo';

export const runtime = 'nodejs';

type RouteCtx = { params: Promise<{ id: string }> };

export const GET = handle('styles.departments', async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const repo = getRepo();
  const env = getServerEnv();

  const [style, contacts] = await Promise.all([
    repo.getStyle(id),
    repo.listContacts({ activeOnly: true }),
  ]);

  if (!style) {
    throw new AppError('NOT_FOUND', `Style ${id} not found`);
  }

  const [effectiveTp] = applyOverrides(style.extractedData, style.missingFields);
  const costing =
    style.costingResult ??
    computeCosting(
      buildCostingInput({
        techPack: style.extractedData,
        missingFields: style.missingFields,
        params: style.costingParams,
      }),
    );

  const buyerContact = contacts.find(
    (c) => c.department === 'buyer_clarification' && c.isActive,
  );
  const buyerEmail =
    style.buyerEmail ??
    buildBuyerEmail({
      techPack: effectiveTp,
      missingFields: style.missingFields,
      factoryName: env.FACTORY_NAME,
      buyerContactName: buyerContact?.contactName,
    });

  const payloads = buildDepartmentPayloads({
    style,
    techPack: effectiveTp,
    missingFields: style.missingFields,
    costing,
    buyerEmail,
    contacts,
    factoryName: env.FACTORY_NAME,
    previous: style.departmentDrafts,
  });

  return ok(payloads);
});
