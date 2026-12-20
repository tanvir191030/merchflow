import type { MissingField } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';
import { fmtInt } from './format';

export interface BuyerEmailInput {
  techPack: ExtractedTechPack;
  missingFields: MissingField[];
  factoryName: string;
  merchandiserName?: string;
  buyerContactName?: string | null;
}

/**
 * Deterministic buyer clarification email generator.
 * NEVER includes prices, rates, CM, commercial %, margin %, or FOB.
 */
export function buildBuyerEmail(args: BuyerEmailInput): {
  subject: string;
  bodyText: string;
} {
  const {
    techPack,
    missingFields,
    factoryName,
    merchandiserName = 'Merchandising Team',
    buyerContactName,
  } = args;

  const styleNo = techPack.meta.styleNo ?? 'TBD';
  const styleName = techPack.meta.styleName ?? 'Garment Style';
  const buyer = techPack.meta.buyer ?? 'Valued Buyer';
  const season = techPack.meta.season ?? 'Upcoming Season';
  const totalQty = techPack.orderQuantities.totalQty;
  const qtyText = totalQty !== null ? `${fmtInt(totalQty)} pcs` : 'order quantity TBD';

  const openIncluded = missingFields.filter(
    (f) => f.status === 'open' && f.includeInBuyerEmail,
  );

  const greeting = `Dear ${buyerContactName?.trim() || 'Sir/Madam'},`;

  if (openIncluded.length === 0) {
    return {
      subject: `Tech Pack Confirmation – Style ${styleNo}`,
      bodyText: [
        greeting,
        '',
        `Greetings from ${factoryName}.`,
        '',
        `Thank you for sharing the tech pack for Style ${styleNo} – ${styleName} (${season}, ${qtyText}). All required technical specifications, measurements, trims, and packing details have been verified and confirmed for pre-production planning.`,
        '',
        'We are proceeding with fabric booking, trims procurement, and sample room scheduling per the T&A calendar.',
        '',
        'Best regards,',
        merchandiserName,
        'Merchandising Department',
        factoryName,
      ].join('\n'),
    };
  }

  const critical = openIncluded.filter((f) => f.severity === 'critical');
  const warnings = openIncluded.filter((f) => f.severity === 'warning');

  const lines: string[] = [
    greeting,
    '',
    `Greetings from ${factoryName}.`,
    '',
    `Thank you for sharing the tech pack for Style ${styleNo} – ${styleName} (${season}, ${qtyText}). While preparing the pre-costing and bulk booking, our merchandising team found the following details missing or unclear. Kindly confirm them at your earliest convenience so that we can proceed without delaying the T&A calendar.`,
    '',
  ];

  let idx = 1;
  if (critical.length > 0) {
    lines.push('Required before bulk fabric booking:');
    for (const f of critical) {
      lines.push(`  ${idx}. ${f.label} – ${f.buyerQuestion}`);
      idx += 1;
    }
    lines.push('');
  }

  if (warnings.length > 0) {
    lines.push('Required before trims booking / packing:');
    for (const f of warnings) {
      lines.push(`  ${idx}. ${f.label} – ${f.buyerQuestion}`);
      idx += 1;
    }
    lines.push('');
  }

  lines.push(
    'Until we receive your confirmation, our costing uses provisional industry-standard assumptions, which may change after your reply.',
    '',
    'Looking forward to your kind response.',
    '',
    'Best regards,',
    merchandiserName,
    'Merchandising Department',
    factoryName,
  );

  const subject = `Clarification Required – Style ${styleNo} (${styleName}) – ${buyer} – ${season}`.slice(
    0,
    200,
  );

  return {
    subject,
    bodyText: lines.join('\n'),
  };
}
