import 'server-only';
import ExcelJS from 'exceljs';
import type { StyleRecord } from '@/types/db';
import { AppError } from './api';
import { buildCostingInput } from './costing-input-builder';
import { applyOverrides } from './gap-radar';

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF0F172A' },
};

const ZEBRA_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF8FAFC' },
};

const FOB_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFEEF2FF' },
};

const AMBER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFEF3C7' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
};

function styleHeaderRow(row: ExcelJS.Row) {
  row.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = HEADER_FILL;
  row.alignment = { vertical: 'middle' };
  row.height = 22;
  row.eachCell((cell) => {
    cell.border = THIN_BORDER;
  });
}

function styleDataRow(row: ExcelJS.Row, zebra: boolean) {
  row.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
  if (zebra) row.fill = ZEBRA_FILL;
  row.height = 19;
  row.eachCell((cell) => {
    cell.border = THIN_BORDER;
  });
}

function configurePrint(ws: ExcelJS.Worksheet, freezeRow?: number) {
  ws.pageSetup = {
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  if (freezeRow) {
    ws.views = [{ state: 'frozen', ySplit: freezeRow }];
  }
}

export async function buildCostingWorkbook(
  style: StyleRecord,
  factoryName: string,
): Promise<Buffer> {
  const costing = style.costingResult;
  if (!costing || costing.blocked) {
    throw new AppError(
      'VALIDATION_ERROR',
      `Costing blocked: ${(costing?.blockers ?? ['No costing computed']).join('; ')}`,
    );
  }

  const [effectiveTp] = applyOverrides(style.extractedData, style.missingFields);
  const input = buildCostingInput({
    techPack: style.extractedData,
    missingFields: style.missingFields,
    params: style.costingParams,
  });

  const wb = new ExcelJS.Workbook();
  wb.creator = 'MerchFlow AI';
  wb.created = new Date();

  const moneyDz = '"$"#,##0.00';
  const moneyPc = '"$"#,##0.0000';
  const kgFmt = '0.000 "kg"';
  const ydFmt = '0.00 "yd"';
  const pctFmt = '0.0%';
  const intFmt = '#,##0';

  /* ================= 1. FOB Summary ================= */
  const ws1 = wb.addWorksheet('1. FOB Summary');
  ws1.columns = [
    { width: 34 },
    { width: 18 },
    { width: 18 },
    { width: 16 },
  ];

  ws1.mergeCells('A1:D1');
  ws1.getCell('A1').value = 'FOB COSTING SHEET';
  ws1.getCell('A1').font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FF0F172A' } };

  ws1.mergeCells('A2:D2');
  ws1.getCell('A2').value = factoryName;
  ws1.getCell('A2').font = { name: 'Calibri', size: 11, color: { argb: 'FF64748B' } };

  const metaRows: Array<[string, string | number]> = [
    ['Buyer', style.buyer ?? '—'],
    ['Style No', style.styleNo],
    ['Style Name', style.styleName ?? '—'],
    ['Season', style.season ?? '—'],
    ['Garment Type', `${style.garmentType.toUpperCase()} · ${style.productCategory}`],
    ['Order Quantity', style.orderQty ?? 0],
    ['Base Size / Snapshot', `${input.baseSize} · ${style.costingParams.rateSnapshot.takenAt.slice(0, 10)}`],
  ];

  metaRows.forEach(([label, val], idx) => {
    const r = ws1.getRow(4 + idx);
    r.getCell(1).value = label;
    r.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };
    r.getCell(2).value = val;
    r.getCell(2).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
    if (label === 'Order Quantity') r.getCell(2).numFmt = intFmt;
  });

  if (costing.isProvisional) {
    const openCrit = style.missingFields
      .filter((f) => f.severity === 'critical' && f.status === 'open')
      .map((f) => f.label)
      .join(', ');
    ws1.mergeCells('A12:D12');
    const c = ws1.getCell('A12');
    c.value = `PROVISIONAL – assumptions in use: ${openCrit || 'provisional fallback values'}`;
    c.fill = AMBER_FILL;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF92400E' } };
    c.border = THIN_BORDER;
  }

  const hdr1 = ws1.getRow(14);
  hdr1.values = ['Cost Head', '$/dz', '$/pc', '% of FOB'];
  styleHeaderRow(hdr1);

  const fobDz = costing.cost.fobPerDz || 1;
  const ledger: Array<{
    label: string;
    dz: number;
    bold?: boolean;
    highlight?: boolean;
  }> = [
    { label: 'Fabric', dz: costing.cost.fabricPerDz },
    { label: 'Trims (incl. Thread & Carton)', dz: costing.cost.trimsPerDz },
    { label: 'Wash / Print / Embroidery', dz: costing.cost.decorationPerDz },
    { label: 'CM (Cost of Making)', dz: costing.cost.cmPerDz },
    { label: 'Subtotal (Manufacturing)', dz: costing.cost.subtotalPerDz, bold: true },
    {
      label: `Commercial & LC (${style.costingParams.commercialPct}%)`,
      dz: costing.cost.commercialPerDz,
    },
    { label: 'Total Cost', dz: costing.cost.totalCostPerDz, bold: true },
    {
      label: `Factory Margin (${style.costingParams.marginPct}% markup)`,
      dz: costing.cost.marginPerDz,
    },
    {
      label: `FOB (${effectiveTp.orderQuantities.incoterm ?? 'FOB Chattogram'})`,
      dz: costing.cost.fobPerDz,
      bold: true,
      highlight: true,
    },
  ];

  ledger.forEach((item, idx) => {
    const r = ws1.getRow(15 + idx);
    r.values = [item.label, item.dz, item.dz / 12, item.dz / fobDz];
    styleDataRow(r, idx % 2 === 1 && !item.highlight);
    r.getCell(2).numFmt = moneyDz;
    r.getCell(3).numFmt = moneyPc;
    r.getCell(4).numFmt = pctFmt;
    if (item.bold) {
      r.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    }
    if (item.highlight) {
      r.fill = FOB_FILL;
      r.eachCell((cell) => {
        cell.border = {
          ...THIN_BORDER,
          top: { style: 'medium', color: { argb: 'FF4F46E5' } },
          bottom: { style: 'medium', color: { argb: 'FF4F46E5' } },
        };
      });
    }
  });

  const ovRow = ws1.getRow(15 + ledger.length + 1);
  ovRow.values = ['Total Order Value', costing.cost.totalOrderValue, '', ''];
  ovRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF4F46E5' } };
  ovRow.getCell(2).numFmt = moneyDz;
  configurePrint(ws1, 14);

  /* ================= 2. Fabric Consumption ================= */
  const ws2 = wb.addWorksheet('2. Fabric Consumption');
  ws2.columns = [
    { width: 26 },
    { width: 12 },
    { width: 10 },
    { width: 14 },
    { width: 14 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
  ];

  if (costing.knit && input.knit) {
    const h = ws2.getRow(1);
    h.values = ['Component', 'Fabric', 'Pcs', 'L (cm)', 'W (cm)', 'SF', 'Area (cm²)', 'Derivation'];
    styleHeaderRow(h);

    input.knit.components.forEach((c, idx) => {
      const area = c.pieces * c.lengthCm * c.widthCm * costing.knit!.shrinkFactor;
      const r = ws2.getRow(2 + idx);
      r.values = [c.name, c.fabric, c.pieces, c.lengthCm, c.widthCm, costing.knit!.shrinkFactor, area, c.derivation];
      styleDataRow(r, idx % 2 === 1);
    });

    const startRow = input.knit.components.length + 4;
    const h2 = ws2.getRow(startRow);
    h2.values = ['Fabric Role', 'GSM', 'Net kg/dz', 'Wastage %', 'Finished kg/dz', 'Process Loss %', 'Grey kg/dz', '$/dz'];
    styleHeaderRow(h2);

    costing.knit.fabrics.forEach((fab, idx) => {
      const r = ws2.getRow(startRow + 1 + idx);
      r.values = [
        fab.role.toUpperCase(),
        fab.gsm,
        fab.netKgPerDz,
        input.knit!.cuttingWastagePct / 100,
        fab.finishedKgPerDz,
        input.knit!.processLossPct / 100,
        fab.greyKgPerDz,
        fab.costPerDz,
      ];
      styleDataRow(r, idx % 2 === 1);
      r.getCell(3).numFmt = kgFmt;
      r.getCell(4).numFmt = pctFmt;
      r.getCell(5).numFmt = kgFmt;
      r.getCell(6).numFmt = pctFmt;
      r.getCell(7).numFmt = kgFmt;
      r.getCell(8).numFmt = moneyDz;
    });
  } else if (costing.woven && input.woven) {
    const h = ws2.getRow(1);
    h.values = ['Piece', 'Pcs', 'L (in)', 'W (in)', 'Area (in²)', 'Derivation'];
    styleHeaderRow(h);

    input.woven.pieces.forEach((p, idx) => {
      const r = ws2.getRow(2 + idx);
      r.values = [p.name, p.pieces, p.lengthIn, p.widthIn, p.pieces * p.lengthIn * p.widthIn, p.derivation];
      styleDataRow(r, idx % 2 === 1);
    });

    const startRow = input.woven.pieces.length + 4;
    const h2 = ws2.getRow(startRow);
    h2.values = ['Mode', 'Usable Width (in)', 'Efficiency %', 'Net yd/dz', 'Wastage %', 'Gross yd/dz', '$/yd', '$/dz'];
    styleHeaderRow(h2);

    const r = ws2.getRow(startRow + 1);
    r.values = [
      costing.woven.mode,
      input.woven.usableWidthIn,
      input.woven.markerEfficiencyPct / 100,
      costing.woven.ydsPerDzNet,
      input.woven.wastagePct / 100,
      costing.woven.ydsPerDzGross,
      input.woven.fabricRatePerYd,
      costing.woven.fabricCostPerDz,
    ];
    styleDataRow(r, false);
    r.getCell(3).numFmt = pctFmt;
    r.getCell(4).numFmt = ydFmt;
    r.getCell(5).numFmt = pctFmt;
    r.getCell(6).numFmt = ydFmt;
    r.getCell(7).numFmt = moneyDz;
    r.getCell(8).numFmt = moneyDz;
  }
  configurePrint(ws2, 1);

  /* ================= 3. Trims BOM ================= */
  const ws3 = wb.addWorksheet('3. Trims BOM');
  ws3.columns = [
    { width: 34 },
    { width: 14 },
    { width: 16 },
    { width: 12 },
    { width: 14 },
    { width: 12 },
    { width: 12 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
  ];
  const h3 = ws3.getRow(1);
  h3.values = [
    'Item',
    'Category',
    'Spec/Size',
    'Cons/pc',
    'Unit Price/pc',
    'Purchase Unit',
    'Wastage %',
    'Cost/pc',
    'Bulk Qty (pcs)',
    'Purchase Qty',
  ];
  styleHeaderRow(h3);

  costing.trimsBom.forEach((line, idx) => {
    const orig = effectiveTp.trims.find(
      (_, i) => `${effectiveTp.trims[i].category}:${i}` === line.lineId,
    );
    const r = ws3.getRow(2 + idx);
    r.values = [
      line.name,
      line.category,
      orig?.size ?? '—',
      line.consumptionPerPc,
      line.unitCostPerPc,
      line.purchaseUnit,
      line.wastagePct / 100,
      line.costPerPc,
      line.totalQty,
      line.purchaseQty,
    ];
    styleDataRow(r, idx % 2 === 1);
    r.getCell(5).numFmt = moneyPc;
    r.getCell(7).numFmt = pctFmt;
    r.getCell(8).numFmt = moneyPc;
    r.getCell(9).numFmt = intFmt;
    r.getCell(10).numFmt = intFmt;
  });

  const threadRowIdx = costing.trimsBom.length + 3;
  const tr = ws3.getRow(threadRowIdx);
  tr.values = [
    'Sewing Thread (40/2 Spun Poly)',
    'thread',
    `${costing.thread.grossMetersPerPc.toFixed(2)} m/pc gross`,
    1,
    input.thread.conePrice,
    'cone',
    input.thread.wastagePct / 100,
    costing.thread.costPerPc,
    costing.thread.totalCones,
    costing.thread.totalCones,
  ];
  styleDataRow(tr, false);
  tr.getCell(5).numFmt = moneyDz;
  tr.getCell(7).numFmt = pctFmt;
  tr.getCell(8).numFmt = moneyPc;

  const ctnRow = ws3.getRow(threadRowIdx + 1);
  ctnRow.values = [
    '5-Ply Export Master Carton',
    'carton',
    `${input.packing.pcsPerCarton} pcs/ctn (${input.packing.ratioType})`,
    1 / input.packing.pcsPerCarton,
    input.packing.cartonPrice,
    'carton',
    input.packing.cartonWastagePct / 100,
    costing.cartons.costPerPc,
    costing.cartons.total,
    costing.cartons.total,
  ];
  styleDataRow(ctnRow, true);
  ctnRow.getCell(5).numFmt = moneyDz;
  ctnRow.getCell(7).numFmt = pctFmt;
  ctnRow.getCell(8).numFmt = moneyPc;
  configurePrint(ws3, 1);

  /* ================= 4. Bulk Booking ================= */
  const ws4 = wb.addWorksheet('4. Bulk Booking');
  ws4.columns = [
    { width: 22 },
    { width: 12 },
    { width: 12 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
  ];
  const h4 = ws4.getRow(1);
  h4.values = ['Colorway', 'Fabric Role', 'Dozens', 'Finished Qty', 'Grey Qty', 'Booking Qty'];
  styleHeaderRow(h4);

  costing.bulkFabric.forEach((b, idx) => {
    const r = ws4.getRow(2 + idx);
    r.values = [b.colorway, b.role.toUpperCase(), b.dozens, b.finishedQty, b.greyQty ?? '—', b.bookingQty];
    styleDataRow(r, idx % 2 === 1);
    r.getCell(4).numFmt = b.unit === 'kg' ? kgFmt : ydFmt;
    if (b.greyQty !== null) r.getCell(5).numFmt = kgFmt;
    r.getCell(6).numFmt = intFmt;
  });

  const cStart = costing.bulkFabric.length + 4;
  const h4b = ws4.getRow(cStart);
  h4b.values = ['Colorway', 'Thread Cones', 'Master Cartons'];
  styleHeaderRow(h4b);
  input.colors.forEach((c, idx) => {
    const cones = costing.thread.conesByColor.find((x) => x.colorway === c.colorway)?.cones ?? 0;
    const ctns = costing.cartons.byColor.find((x) => x.colorway === c.colorway)?.cartons ?? 0;
    const r = ws4.getRow(cStart + 1 + idx);
    r.values = [c.colorway, cones, ctns];
    styleDataRow(r, idx % 2 === 1);
    r.getCell(2).numFmt = intFmt;
    r.getCell(3).numFmt = intFmt;
  });
  configurePrint(ws4, 1);

  /* ================= 5. Formula Trace ================= */
  const ws5 = wb.addWorksheet('5. Formula Trace');
  ws5.columns = [
    { width: 28 },
    { width: 32 },
    { width: 40 },
    { width: 16 },
    { width: 12 },
  ];
  const h5 = ws5.getRow(1);
  h5.values = ['Step', 'Formula', 'Substituted', 'Result', 'Unit'];
  styleHeaderRow(h5);

  costing.trace.forEach((t, idx) => {
    const r = ws5.getRow(2 + idx);
    r.values = [t.label, t.expression, t.substituted, t.result, t.unit];
    styleDataRow(r, idx % 2 === 1);
  });
  configurePrint(ws5, 1);

  /* ================= 6. Open Gaps ================= */
  const ws6 = wb.addWorksheet('6. Open Gaps');
  ws6.columns = [
    { width: 28 },
    { width: 14 },
    { width: 14 },
    { width: 38 },
    { width: 28 },
  ];
  const h6 = ws6.getRow(1);
  h6.values = ['Field', 'Severity', 'Status', 'Fallback Used', 'Override Value'];
  styleHeaderRow(h6);

  style.missingFields.forEach((g, idx) => {
    const r = ws6.getRow(2 + idx);
    r.values = [
      g.label,
      g.severity.toUpperCase(),
      g.status.toUpperCase(),
      g.fallbackLabel,
      g.overrideValue !== null ? JSON.stringify(g.overrideValue) : '—',
    ];
    styleDataRow(r, idx % 2 === 1);
  });
  configurePrint(ws6, 1);

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
