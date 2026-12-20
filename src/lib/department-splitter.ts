import type { Department } from '@/types/common';
import type { CostingResult } from '@/types/costing';
import type { ContactRecord, StyleRecord } from '@/types/db';
import type {
  DepartmentPayload,
  DepartmentSummaryItem,
  PayloadTable,
} from '@/types/department';
import type { MissingField } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';
import {
  CUT_ALLOWANCE_PCT,
  DEPARTMENTS,
  deriveShadeDepth,
  THREAD_RATIOS,
} from './constants';
import { fmtDate, fmtInt, fmtNum } from './format';
import { ceilSafe, round } from './numbers';

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderEmailHtml(args: {
  title: string;
  styleNo: string;
  buyer: string;
  summary: DepartmentSummaryItem[];
  tables: PayloadTable[];
  bodyText: string;
  warnings: string[];
  factoryName: string;
}): string {
  const { title, styleNo, buyer, summary, tables, bodyText, warnings, factoryName } = args;

  const warningBlock =
    warnings.length > 0
      ? `<div style="margin:0 0 16px;padding:10px 14px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;color:#92400E;font-size:12px;">${warnings
          .map((w) => `<div><strong>Notice:</strong> ${escapeHtml(w)}</div>`)
          .join('')}</div>`
      : '';

  const summaryRows = summary
    .map(
      (item) =>
        `<tr><td style="padding:6px 10px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:600;color:#334155;width:36%;">${escapeHtml(
          item.label,
        )}</td><td style="padding:6px 10px;border:1px solid #E2E8F0;color:#0F172A;">${escapeHtml(
          item.value,
        )}</td></tr>`,
    )
    .join('');

  const tablesHtml = tables
    .map((tbl) => {
      const headers = tbl.columns
        .map(
          (col) =>
            `<th style="padding:7px 10px;border:1px solid #E2E8F0;background:#F8FAFC;text-align:left;font-size:11px;text-transform:uppercase;color:#64748B;">${escapeHtml(
              col,
            )}</th>`,
        )
        .join('');
      const rows = tbl.rows
        .map(
          (row) =>
            `<tr>${row
              .map(
                (cell) =>
                  `<td style="padding:6px 10px;border:1px solid #E2E8F0;color:#0F172A;font-size:12px;">${escapeHtml(
                    String(cell),
                  )}</td>`,
              )
              .join('')}</tr>`,
        )
        .join('');
      return `<div style="margin:18px 0;"><div style="font-size:13px;font-weight:600;color:#0F172A;margin:0 0 6px;">${escapeHtml(
        tbl.title,
      )}</div><table style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:12px;"><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
    })
    .join('');

  const paragraphs = bodyText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 10px;line-height:1.55;color:#334155;">${escapeHtml(p).replace(
          /\n/g,
          '<br />',
        )}</p>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:20px;background:#F8FAFC;font-family:Arial,sans-serif;font-size:13px;color:#0F172A;">
  <div style="max-width:720px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;padding:22px;">
    <div style="border-bottom:1px solid #E2E8F0;padding-bottom:12px;margin-bottom:16px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#4F46E5;">MerchFlow AI · ${escapeHtml(
        title,
      )}</div>
      <div style="font-size:16px;font-weight:700;color:#0F172A;margin-top:4px;">Style ${escapeHtml(
        styleNo,
      )} · ${escapeHtml(buyer)}</div>
    </div>
    ${warningBlock}
    ${
      summary.length > 0
        ? `<table style="border-collapse:collapse;width:100%;margin-bottom:16px;font-size:12.5px;"><tbody>${summaryRows}</tbody></table>`
        : ''
    }
    ${tablesHtml}
    <div style="margin-top:16px;padding-top:14px;border-top:1px solid #E2E8F0;">${paragraphs}</div>
    <div style="margin-top:18px;padding-top:10px;border-top:1px solid #F1F5F9;font-size:11px;color:#64748B;">
      Sent via MerchFlow AI · ${escapeHtml(factoryName)} · ${escapeHtml(
        new Date().toISOString().slice(0, 10),
      )}
    </div>
  </div>
</body>
</html>`;
}

function buildWhatsappText(args: {
  deptTitle: string;
  styleNo: string;
  buyer: string;
  summary: DepartmentSummaryItem[];
  isProvisional: boolean;
}): string {
  const lines: string[] = [
    `*MerchFlow AI · ${args.deptTitle}*`,
    `Style ${args.styleNo} · ${args.buyer}`,
  ];
  for (const s of args.summary.slice(0, 6)) {
    lines.push(`• ${s.label}: ${s.value}`);
  }
  if (args.isProvisional) {
    lines.push('⚠ Provisional – awaiting buyer confirmation');
  }
  lines.push('Full details sent to your email.');
  return lines.join('\n').slice(0, 1000);
}

function buildStandardBodyText(args: {
  deptTitle: string;
  styleNo: string;
  styleName: string;
  buyer: string;
  summary: DepartmentSummaryItem[];
  factoryName: string;
}): string {
  const lines = [
    `Dear ${args.deptTitle} Team,`,
    '',
    `Please find below the pre-production work order for Style ${args.styleNo} (${args.styleName}) for buyer ${args.buyer}:`,
    '',
    ...args.summary.map((s) => `- ${s.label}: ${s.value}`),
    '',
    'Details are in the tables below (email) / attached in the email (WhatsApp).',
    '',
    'Best regards,',
    'Merchandising Department',
    args.factoryName,
  ];
  return lines.join('\n').slice(0, 4000);
}

/**
 * Splits a style into 6 department-tailored payloads.
 * Strictly confidential: NEVER emits prices, CM, commercial %, margin %, or FOB.
 */
export function buildDepartmentPayloads(args: {
  style: Pick<StyleRecord, 'id' | 'styleNo' | 'buyer' | 'styleName' | 'season'>;
  techPack: ExtractedTechPack;
  missingFields: MissingField[];
  costing: CostingResult;
  buyerEmail: { subject: string; bodyText: string };
  contacts: ContactRecord[];
  factoryName: string;
  previous?: DepartmentPayload[] | null;
}): DepartmentPayload[] {
  const {
    style,
    techPack,
    missingFields,
    costing,
    buyerEmail,
    contacts,
    factoryName,
    previous,
  } = args;

  const prevByDept = new Map<Department, DepartmentPayload>(
    (previous ?? []).map((p) => [p.department, p]),
  );

  const styleNo = style.styleNo || techPack.meta.styleNo || 'TBD';
  const buyer = style.buyer || techPack.meta.buyer || 'Buyer';
  const styleName = style.styleName || techPack.meta.styleName || 'Garment Style';

  const openCriticalLabels = missingFields
    .filter((f) => f.severity === 'critical' && f.status === 'open')
    .map((f) => f.label);

  const provisionalWarning = costing.isProvisional
    ? `PROVISIONAL – based on assumed values for: ${
        openCriticalLabels.length > 0
          ? openCriticalLabels.join(', ')
          : 'provisional assumptions'
      }`
    : null;

  const prefixSubject = (raw: string, isInternal: boolean): string => {
    const prefixed =
      isInternal && costing.isProvisional && !raw.startsWith('[PROVISIONAL]')
        ? `[PROVISIONAL] ${raw}`
        : raw;
    return prefixed.slice(0, 200);
  };

  return DEPARTMENTS.map((dept) => {
    const activeContacts = contacts.filter(
      (c) => c.isActive && c.department === dept.key,
    );
    const defaultEmails = activeContacts
      .filter((c) => c.prefersEmail && c.email)
      .map((c) => c.email as string);
    const defaultWhatsapps = activeContacts
      .filter((c) => c.prefersWhatsapp && c.whatsappE164)
      .map((c) => c.whatsappE164 as string);

    const prev = prevByDept.get(dept.key);
    const warnings: string[] = [];
    if (provisionalWarning && dept.key !== 'buyer_clarification') {
      warnings.push(provisionalWarning);
    }

    let title = dept.title;
    let subject = '';
    let summary: DepartmentSummaryItem[] = [];
    let tables: PayloadTable[] = [];
    let bodyText = '';
    let whatsappText = '';
    let forceDisabled = false;

    if (dept.key === 'knitting_dyeing') {
      const mainFab = techPack.fabrics.find((f) => f.role === 'main');
      const ribFab = techPack.fabrics.find((f) => f.role === 'rib');
      const isWoven = techPack.meta.garmentType === 'woven';
      if (isWoven) title = 'Fabric Booking (Woven)';

      const mainBookings = costing.bulkFabric.filter((b) =>
        isWoven ? b.role === 'woven' : b.role === 'main',
      );
      const ribBookings = costing.bulkFabric.filter((b) => b.role === 'rib');
      const totalMainBooking = mainBookings.reduce((s, b) => s + b.bookingQty, 0);
      const totalRibBooking = ribBookings.reduce((s, b) => s + b.bookingQty, 0);
      const totalFinishedKg = mainBookings.reduce((s, b) => s + b.finishedQty, 0);

      const shrinkOpen = missingFields.some(
        (f) => f.fieldKey === 'shrinkage' && f.status === 'open',
      );
      const shrinkLabel =
        techPack.shrinkage.lengthPct !== null &&
        techPack.shrinkage.widthPct !== null
          ? `${techPack.shrinkage.lengthPct}% × ${techPack.shrinkage.widthPct}%${
              shrinkOpen ? ' (assumed)' : ''
            }`
          : 'TBD';

      subject = prefixSubject(
        isWoven
          ? `[Fabric Booking] ${styleNo} – ${buyer} – ${fmtInt(totalMainBooking)} yd`
          : `[Fabric Booking] ${styleNo} – ${buyer} – ${fmtInt(totalMainBooking)} kg grey`,
        true,
      );

      if (isWoven) {
        summary = [
          {
            label: 'Main fabric',
            value: `${mainFab?.construction ?? 'Woven'} ${mainFab?.composition ?? ''}, ${
              mainFab?.usableWidth ? `${fmtNum(mainFab.usableWidth, 0)} cm` : 'width TBD'
            }`.trim(),
          },
          {
            label: 'Total booking',
            value: `${fmtInt(totalMainBooking)} yd (${mainBookings
              .map((b) => `${b.colorway} ${fmtInt(b.bookingQty)}`)
              .join(' · ')})`,
          },
          {
            label: 'Consumption',
            value: `${fmtNum(costing.woven?.ydsPerDzGross ?? 0, 2)} yd/dz gross`,
          },
          { label: 'Shrinkage', value: shrinkLabel },
          {
            label: 'Ship date',
            value: fmtDate(techPack.orderQuantities.shipmentDate),
          },
        ];

        tables = [
          {
            title: 'Fabric Booking by Colour',
            columns: ['Colour', 'Pantone', 'Shade', 'Fabric', 'Gross yd', 'Booking yd'],
            rows: mainBookings.map((b) => {
              const cw = techPack.colorways.find((c) => c.name === b.colorway);
              return [
                b.colorway,
                cw?.pantone ?? '—',
                cw ? deriveShadeDepth(cw) : 'medium',
                mainFab?.description ?? mainFab?.construction ?? 'Main',
                fmtNum(b.finishedQty, 2),
                fmtInt(b.bookingQty),
              ];
            }),
          },
        ];
      } else {
        summary = [
          {
            label: 'Main fabric',
            value: `${mainFab?.construction ?? 'Knit'} ${mainFab?.composition ?? ''}, ${
              mainFab?.gsm ?? 'TBD'
            } GSM`.trim(),
          },
          ...(ribFab
            ? [
                {
                  label: 'Rib',
                  value: `${ribFab.construction ?? 'Rib'} ${ribFab.composition ?? ''}, ${
                    ribFab.gsm ?? 'TBD'
                  } GSM`.trim(),
                },
              ]
            : []),
          {
            label: 'Grey booking',
            value: `${fmtInt(totalMainBooking)} kg (${mainBookings
              .map((b) => `${b.colorway} ${fmtInt(b.bookingQty)}`)
              .join(' · ')})`,
          },
          ...(totalRibBooking > 0
            ? [
                {
                  label: 'Rib booking',
                  value: `${fmtInt(totalRibBooking)} kg (${ribBookings
                    .map((b) => `${b.colorway} ${fmtInt(b.bookingQty)}`)
                    .join(' · ')})`,
                },
              ]
            : [
                {
                  label: 'Total finished',
                  value: `${fmtNum(totalFinishedKg, 2)} kg`,
                },
              ]),
          { label: 'Shrinkage', value: shrinkLabel },
          {
            label: 'Ship date',
            value: fmtDate(techPack.orderQuantities.shipmentDate),
          },
        ];

        tables = [
          {
            title: 'Fabric Booking by Colour',
            columns: [
              'Colour',
              'Pantone',
              'Shade',
              'Fabric',
              'GSM',
              'Finished kg',
              'Grey kg',
              'Booking kg',
            ],
            rows: costing.bulkFabric.map((b) => {
              const cw = techPack.colorways.find((c) => c.name === b.colorway);
              const fab = b.role === 'rib' ? ribFab : mainFab;
              const cons = costing.knit?.fabrics.find((f) => f.role === b.role);
              return [
                b.colorway,
                cw?.pantone ?? '—',
                cw ? deriveShadeDepth(cw) : 'medium',
                b.role === 'rib' ? 'Rib' : 'Main',
                cons?.gsm ?? fab?.gsm ?? '—',
                fmtNum(b.finishedQty, 2),
                fmtNum(b.greyQty ?? 0, 2),
                fmtInt(b.bookingQty),
              ];
            }),
          },
        ];
      }
    } else if (dept.key === 'store_trims') {
      const buttonLine = costing.trimsBom.find((t) => t.category === 'button');
      const ppc = techPack.packing.pcsPerCarton ?? 24;
      const ratioType = techPack.packing.ratioType ?? 'solid';

      subject = prefixSubject(
        `[Trims Booking] ${styleNo} – ${buyer} – ${costing.trimsBom.length} items`,
        true,
      );

      summary = [
        { label: 'Trim lines', value: `${costing.trimsBom.length} BOM items` },
        ...(buttonLine
          ? [
              {
                label: 'Buttons',
                value: `${fmtInt(buttonLine.totalQty)} pcs (${fmtInt(
                  buttonLine.purchaseQty,
                )} ${buttonLine.purchaseUnit})`,
              },
            ]
          : []),
        {
          label: 'Thread cones',
          value: `${fmtInt(costing.thread.totalCones)} cones (${costing.thread.conesByColor
            .map((c) => `${c.colorway} ${c.cones}`)
            .join(' · ')})`,
        },
        {
          label: 'Cartons',
          value: `${fmtInt(costing.cartons.total)} ctns @ ${ppc} pcs/ctn (${ratioType})`,
        },
        {
          label: 'Packing method',
          value: techPack.packing.method ?? 'Standard export polybag & carton',
        },
      ];

      tables = [
        {
          title: 'Trims BOM',
          columns: [
            'Item',
            'Spec/Size',
            'Per pc',
            'Wastage %',
            'Bulk qty',
            'Unit',
            'Purchase qty',
          ],
          rows: costing.trimsBom.map((line) => {
            const origTrim = techPack.trims.find(
              (_, i) => `${techPack.trims[i].category}:${i}` === line.lineId,
            );
            return [
              line.name,
              origTrim?.size ?? '—',
              fmtNum(line.consumptionPerPc, 2),
              `${line.wastagePct}%`,
              fmtInt(line.totalQty),
              line.purchaseUnit,
              fmtInt(line.purchaseQty),
            ];
          }),
        },
        {
          title: 'Sewing Thread Cones',
          columns: ['Colour', 'Gross m/pc', 'Cones (4,000 m)'],
          rows: costing.thread.conesByColor.map((c) => [
            c.colorway,
            fmtNum(costing.thread.grossMetersPerPc, 2),
            fmtInt(c.cones),
          ]),
        },
        {
          title: 'Export Master Cartons',
          columns: ['Colour', 'Pcs/ctn', 'Ratio', 'Cartons'],
          rows: costing.cartons.byColor.map((c) => [
            c.colorway,
            ppc,
            techPack.packing.assortmentRatio ?? ratioType,
            fmtInt(c.cartons),
          ]),
        },
      ];
    } else if (dept.key === 'cad_cutting') {
      const baseSize = techPack.measurements.baseSize ?? 'L';
      const consumptionLabel =
        techPack.meta.garmentType === 'knit'
          ? `${fmtNum(costing.knit?.totalGreyKgPerDz ?? 0, 3)} kg/dz grey`
          : `${fmtNum(costing.woven?.ydsPerDzGross ?? 0, 2)} yd/dz gross`;
      const mainFab = techPack.fabrics.find((f) => f.role === 'main');

      subject = prefixSubject(
        `[CAD & Cutting] ${styleNo} – Base ${baseSize} – ${consumptionLabel}`,
        true,
      );

      summary = [
        { label: 'Base size', value: baseSize },
        { label: 'Consumption', value: consumptionLabel },
        {
          label: 'Usable width',
          value:
            mainFab?.usableWidth !== null && mainFab?.usableWidth !== undefined
              ? `${fmtNum(mainFab.usableWidth, 1)} ${mainFab.usableWidthUnit ?? 'cm'}`
              : 'TBD',
        },
        {
          label: 'Shrinkage',
          value:
            techPack.shrinkage.lengthPct !== null
              ? `${techPack.shrinkage.lengthPct}% L × ${techPack.shrinkage.widthPct}% W`
              : 'TBD',
        },
        {
          label: 'Size ratio',
          value: techPack.orderQuantities.sizeRatio ?? 'Per breakdown',
        },
      ];

      const sizes = techPack.measurements.sizes;
      tables = [
        {
          title: `Measurement Chart (${techPack.measurements.unit})`,
          columns: ['Code', 'POM', 'Tol ±', ...sizes],
          rows: techPack.measurements.points.map((pt) => [
            pt.code ?? '—',
            pt.description,
            pt.tolerance !== null ? String(pt.tolerance) : '—',
            ...sizes.map((sz) => {
              const v = pt.values[sz];
              return v !== null && v !== undefined ? String(v) : '—';
            }),
          ]),
        },
        {
          title: `Cut Plan (+${CUT_ALLOWANCE_PCT}% Cut Allowance)`,
          columns: ['Colour', 'Size', 'Order qty', `Cut qty (+${CUT_ALLOWANCE_PCT}%)`],
          rows: techPack.orderQuantities.breakdown.map((row) => [
            row.colorway,
            row.size,
            fmtInt(row.qty),
            fmtInt(ceilSafe(row.qty * (1 + CUT_ALLOWANCE_PCT / 100))),
          ]),
        },
      ];
    } else if (dept.key === 'sample_ie') {
      const seams = techPack.seams;
      const stitchClasses = Array.from(new Set(seams.map((s) => s.stitchClass)));

      subject = prefixSubject(
        `[Sample & IE] ${styleNo} – ${techPack.meta.productCategory} – ${seams.length} operations`,
        true,
      );

      summary = [
        {
          label: 'Product',
          value: `${techPack.meta.garmentType.toUpperCase()} ${techPack.meta.productCategory} (${styleName})`,
        },
        {
          label: 'Sample plan',
          value: `${techPack.sampleRequirements.length} stages`,
        },
        { label: 'Seams', value: `${seams.length} specified operations` },
        {
          label: 'Thread / pc',
          value: `${fmtNum(costing.thread.netMetersPerPc, 2)} m net (${fmtNum(
            costing.thread.grossMetersPerPc,
            2,
          )} m gross)`,
        },
        {
          label: 'Stitch classes',
          value: stitchClasses.length > 0 ? stitchClasses.join(', ') : 'Standard',
        },
      ];

      tables = [
        {
          title: 'Seam & Stitch List',
          columns: ['Operation', 'Stitch class', 'Length (cm)', 'Thread (m)'],
          rows: seams.map((s) => {
            const len = s.length ?? 0;
            const k = THREAD_RATIOS[s.stitchClass] ?? 2.5;
            return [
              s.name,
              s.stitchClass,
              s.length !== null ? fmtNum(len, 1) : 'Template',
              s.length !== null ? fmtNum(round((len / 100) * k, 2), 2) : '—',
            ];
          }),
        },
        {
          title: 'Sample Plan',
          columns: ['Sample Type', 'Qty', 'Size', 'Due Date'],
          rows: techPack.sampleRequirements.map((sr) => [
            sr.type,
            sr.qty !== null ? fmtInt(sr.qty) : '—',
            sr.size ?? '—',
            fmtDate(sr.dueDate),
          ]),
        },
      ];
    } else if (dept.key === 'wash_print_emb') {
      const decos = techPack.decorations;
      if (decos.length === 0) {
        forceDisabled = true;
        subject = prefixSubject(`[Wash/Print/Emb] ${styleNo} – None`, true);
        summary = [
          {
            label: 'Operations',
            value: 'No wash/print/embroidery in this style.',
          },
        ];
        tables = [];
      } else {
        const types = Array.from(new Set(decos.map((d) => d.type))).join('/');
        subject = prefixSubject(`[Wash/Print/Emb] ${styleNo} – ${types}`, true);
        summary = decos.map((d) => ({
          label: d.type.toUpperCase(),
          value: `${d.description}${d.placement ? ` (${d.placement})` : ''}${
            d.stitchCount ? ` · ${fmtInt(d.stitchCount)} stitches` : ''
          }`,
        }));
        const totalQty = techPack.orderQuantities.totalQty ?? 0;
        tables = [
          {
            title: 'Decoration Spec',
            columns: [
              'Type',
              'Description',
              'Placement',
              'Size',
              'Stitches / Colours',
              'Order qty',
            ],
            rows: decos.map((d) => [
              d.type,
              d.description,
              d.placement ?? '—',
              d.size ?? '—',
              d.stitchCount
                ? `${fmtInt(d.stitchCount)} st / ${d.colors ?? 1} col`
                : d.colors
                  ? `${d.colors} col`
                  : '—',
              fmtInt(totalQty),
            ]),
          },
        ];
      }
    } else if (dept.key === 'buyer_clarification') {
      const openGaps = missingFields.filter(
        (f) => f.status === 'open' && f.includeInBuyerEmail,
      );
      const critCount = openGaps.filter((f) => f.severity === 'critical').length;
      const warnCount = openGaps.filter((f) => f.severity === 'warning').length;

      subject = buyerEmail.subject.slice(0, 200);
      bodyText = buyerEmail.bodyText.slice(0, 4000);
      summary = [
        {
          label: 'Open questions',
          value:
            openGaps.length > 0
              ? `${openGaps.length} total (${critCount} Critical, ${warnCount} Warning)`
              : 'All specifications confirmed',
        },
        { label: 'Buyer', value: buyer },
        { label: 'Style', value: `${styleNo} · ${styleName}` },
      ];
      tables =
        openGaps.length > 0
          ? [
              {
                title: 'Open Questions',
                columns: ['#', 'Item', 'Severity', 'Question'],
                rows: openGaps.map((g, i) => [
                  i + 1,
                  g.label,
                  g.severity.toUpperCase(),
                  g.buyerQuestion,
                ]),
              },
            ]
          : [];
    }

    if (!bodyText) {
      bodyText = buildStandardBodyText({
        deptTitle: title,
        styleNo,
        styleName,
        buyer,
        summary,
        factoryName,
      });
    }

    whatsappText = buildWhatsappText({
      deptTitle: title,
      styleNo,
      buyer,
      summary,
      isProvisional: costing.isProvisional && dept.key !== 'buyer_clarification',
    });

    const defaultChannels = forceDisabled
      ? { email: false, whatsapp: false }
      : {
          email: defaultEmails.length > 0,
          whatsapp:
            defaultWhatsapps.length > 0 && dept.key !== 'buyer_clarification',
        };

    const defaultApproved =
      !forceDisabled &&
      ((defaultChannels.email && defaultEmails.length > 0) ||
        (defaultChannels.whatsapp && defaultWhatsapps.length > 0));

    // Preserve user edits if previously marked edited === true
    const keepEdits = Boolean(prev?.edited);
    const finalSubject = keepEdits && prev ? prev.subject : subject;
    const finalBodyText = keepEdits && prev ? prev.bodyText : bodyText;
    const finalWhatsappText = keepEdits && prev ? prev.whatsappText : whatsappText;
    const finalRecipients =
      keepEdits && prev
        ? prev.recipients
        : { email: defaultEmails, whatsapp: defaultWhatsapps };
    const finalChannels = keepEdits && prev ? prev.channels : defaultChannels;
    const finalApproved = keepEdits && prev ? prev.approved : defaultApproved;

    const bodyHtml = renderEmailHtml({
      title,
      styleNo,
      buyer,
      summary,
      tables,
      bodyText: finalBodyText,
      warnings,
      factoryName,
    });

    return {
      department: dept.key,
      title,
      icon: dept.icon,
      recipients: finalRecipients,
      channels: finalChannels,
      subject: finalSubject,
      bodyText: finalBodyText,
      whatsappText: finalWhatsappText,
      bodyHtml,
      summary,
      tables,
      warnings,
      approved: finalApproved,
      edited: keepEdits,
    };
  });
}
