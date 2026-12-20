import type {
  BulkFabricBooking,
  CostingInput,
  CostingResult,
  FabricConsumption,
  FormulaTrace,
  TrimBomLineResult,
  TrimCostLine,
} from '@/types/costing';
import {
  DEFAULT_CONE_LENGTH_M,
  DEFAULT_PARAMS,
  THREAD_RATIOS,
} from './constants';
import { ceilSafe, clamp, pct, round, safeDiv } from './numbers';

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function f(n: number, dp = 4): string {
  return String(round(n, dp));
}

export function computeShrinkFactor(lengthPct: number, widthPct: number): number {
  return (1 + pct(lengthPct)) * (1 + pct(widthPct));
}

export function areaOfComponents(
  components: Array<{ lengthCm: number; widthCm: number; pieces: number }>,
  sf: number,
): number {
  return components.reduce(
    (sum, c) => sum + c.pieces * c.lengthCm * c.widthCm * sf,
    0,
  );
}

export function knitNetKgPerDz(areaCm2: number, gsm: number): number {
  return (areaCm2 * gsm * 12) / 10_000_000;
}

export function applyWastage(value: number, wastagePct: number): number {
  return value * (1 + pct(wastagePct));
}

export function applyProcessLoss(
  value: number,
  lossPct: number,
  warnings: string[],
): number {
  if (!Number.isFinite(lossPct) || lossPct >= 100 || lossPct < 0) {
    warnings.push(
      `Process loss guard: invalid lossPct (${lossPct}%). Returned finished weight unchanged.`,
    );
    return value;
  }
  return safeDiv(
    value,
    1 - pct(lossPct),
    warnings,
    'applyProcessLoss (1 - p/100)',
    value,
  );
}

export function weightedDyeingRate(
  colors: CostingInput['colors'],
  warnings: string[],
): number {
  if (colors.length === 0) {
    warnings.push('No colorways available for dyeing rate — defaulted to $1.20/kg');
    return 1.2;
  }
  const totalQty = colors.reduce((s, c) => s + c.qty, 0);
  if (totalQty <= 0) {
    warnings.push('Colorway quantities sum to 0 — used simple mean of dyeing rates');
    const mean =
      colors.reduce((s, c) => s + c.dyeingRatePerKg, 0) / colors.length;
    return mean;
  }
  const weighted = colors.reduce((s, c) => s + c.qty * c.dyeingRatePerKg, 0);
  return safeDiv(weighted, totalQty, warnings, 'weightedDyeingRate', 1.2);
}

export function wovenYdsPerDz(
  input: NonNullable<CostingInput['woven']>,
  sf: number,
  warnings: string[],
): {
  net: number;
  gross: number;
  areaIn2: number | null;
  modeUsed: 'estimate' | 'marker';
} {
  if (input.mode === 'marker') {
    if (
      input.markerLengthIn !== null &&
      input.markerLengthIn > 0 &&
      input.garmentsPerMarker !== null &&
      input.garmentsPerMarker > 0
    ) {
      const ydsPerPcNet = input.markerLengthIn / 36 / input.garmentsPerMarker;
      const net = 12 * ydsPerPcNet;
      const gross = applyWastage(net, input.wastagePct);
      return { net, gross, areaIn2: null, modeUsed: 'marker' };
    }
    warnings.push(
      'CAD marker length or garments/marker missing or <= 0 — fell back to pre-marker estimate mode',
    );
  }

  let usableWidth = input.usableWidthIn;
  if (!Number.isFinite(usableWidth) || usableWidth <= 0) {
    warnings.push(
      `Usable width invalid (${usableWidth}") — substituted ${DEFAULT_PARAMS.defaultUsableWidthIn}"`,
    );
    usableWidth = DEFAULT_PARAMS.defaultUsableWidthIn;
  }

  const eff = clamp(input.markerEfficiencyPct, 50, 95);
  const rawArea = input.pieces.reduce(
    (sum, p) => sum + p.pieces * p.lengthIn * p.widthIn,
    0,
  );
  const areaIn2 = rawArea * sf;
  const effWidth = usableWidth * pct(eff);
  const lengthInPerDz = safeDiv(
    12 * areaIn2,
    effWidth,
    warnings,
    'wovenYdsPerDz effective width',
    0,
  );
  const net = lengthInPerDz / 36;
  const gross = applyWastage(net, input.wastagePct);
  return { net, gross, areaIn2, modeUsed: 'estimate' };
}

export function threadMetersPerPc(
  seams: CostingInput['thread']['seams'],
): number {
  return seams.reduce((sum, s) => {
    const ratio = THREAD_RATIOS[s.stitchClass] ?? 2.5;
    return sum + (s.lengthCm / 100) * ratio;
  }, 0);
}

export function trimLineCostPerPc(line: TrimCostLine): number {
  const unitPerPc =
    line.piecesPerPurchaseUnit > 0
      ? line.unitPrice / line.piecesPerPurchaseUnit
      : 0;
  return line.consumptionPerPc * unitPerPc * (1 + pct(line.wastagePct));
}

export function splitBulk(
  line: TrimCostLine,
  input: CostingInput,
): Array<{ colorway: string | null; size: string | null; qty: number }> {
  const factor = line.consumptionPerPc * (1 + pct(line.wastagePct));

  if (line.splitBy === 'color' && input.colors.length > 0) {
    return input.colors.map((c) => ({
      colorway: c.colorway,
      size: null,
      qty: ceilSafe(c.qty * factor),
    }));
  }

  if (line.splitBy === 'size' && input.sizeBreakdown.length > 0) {
    const bySize = new Map<string, number>();
    for (const row of input.sizeBreakdown) {
      bySize.set(row.size, (bySize.get(row.size) ?? 0) + row.qty);
    }
    return Array.from(bySize.entries()).map(([size, q]) => ({
      colorway: null,
      size,
      qty: ceilSafe(q * factor),
    }));
  }

  if (line.splitBy === 'color_size' && input.sizeBreakdown.length > 0) {
    return input.sizeBreakdown.map((row) => ({
      colorway: row.colorway,
      size: row.size,
      qty: ceilSafe(row.qty * factor),
    }));
  }

  return [
    {
      colorway: null,
      size: null,
      qty: ceilSafe(input.orderQty * factor),
    },
  ];
}

/**
 * Deterministic Merchandising Costing Orchestrator.
 * Never throws. Returns blocked result if input.blockers is non-empty.
 */
export function computeCosting(
  input: CostingInput,
  now: () => string = () => new Date().toISOString(),
): CostingResult {
  const warnings = [...input.warnings];
  const computedAt = now();

  if (input.blockers.length > 0) {
    return {
      blocked: true,
      blockers: [...input.blockers],
      isProvisional: input.provisional,
      knit: null,
      woven: null,
      bulkFabric: [],
      thread: {
        netMetersPerPc: 0,
        grossMetersPerPc: 0,
        costPerPc: 0,
        conesByColor: [],
        totalCones: 0,
      },
      trimsBom: [],
      cartons: { byColor: [], total: 0, costPerPc: 0 },
      cost: {
        fabricPerDz: 0,
        trimsPerDz: 0,
        decorationPerDz: 0,
        cmPerDz: 0,
        subtotalPerDz: 0,
        commercialPerDz: 0,
        totalCostPerDz: 0,
        marginPerDz: 0,
        fobPerDz: 0,
        fobPerPc: 0,
        totalOrderValue: 0,
      },
      breakdownPct: {
        fabric: 0,
        trims: 0,
        decoration: 0,
        cm: 0,
        commercial: 0,
        margin: 0,
      },
      trace: [],
      warnings,
      computedAt,
    };
  }

  const trace: FormulaTrace[] = [];
  const sf = computeShrinkFactor(
    input.shrinkage.lengthPct,
    input.shrinkage.widthPct,
  );

  trace.push({
    id: 'sf',
    group: 'fabric',
    label: 'Shrinkage Factor',
    expression: '(1 + sL/100) × (1 + sW/100)',
    substituted: `${f(1 + pct(input.shrinkage.lengthPct), 4)} × ${f(1 + pct(input.shrinkage.widthPct), 4)}`,
    result: round(sf, 6),
    unit: '×',
  });

  let fabricPerDzRaw = 0;
  let knitResult: CostingResult['knit'] = null;
  let wovenResult: CostingResult['woven'] = null;
  const bulkFabric: BulkFabricBooking[] = [];

  if (input.garmentType === 'knit' && input.knit) {
    const k = input.knit;
    const mainComponents = k.components.filter((c) => c.fabric === 'main');
    const ribComponents = k.components.filter((c) => c.fabric === 'rib');

    for (const c of k.components) {
      const area = c.pieces * c.lengthCm * c.widthCm * sf;
      trace.push({
        id: `area_${slug(c.name)}`,
        group: 'fabric',
        label: `${c.name} area`,
        expression: `${c.derivation} × SF`,
        substituted: `${c.pieces} × ${f(c.lengthCm, 2)} × ${f(c.widthCm, 2)} × ${f(sf, 4)}`,
        result: round(area, 6),
        unit: 'cm²',
      });
    }

    const areaMain = areaOfComponents(mainComponents, sf);
    const areaRib = areaOfComponents(ribComponents, sf);

    trace.push({
      id: 'area_main',
      group: 'fabric',
      label: 'Total Main Fabric Area',
      expression: 'Σ A_i (main)',
      substituted: mainComponents
        .map((c) => f(c.pieces * c.lengthCm * c.widthCm * sf, 2))
        .join(' + '),
      result: round(areaMain, 6),
      unit: 'cm²',
    });

    if (ribComponents.length > 0 && k.rib) {
      trace.push({
        id: 'area_rib',
        group: 'fabric',
        label: 'Total Rib Fabric Area',
        expression: 'Σ A_i (rib)',
        substituted: ribComponents
          .map((c) => f(c.pieces * c.lengthCm * c.widthCm * sf, 2))
          .join(' + '),
        result: round(areaRib, 6),
        unit: 'cm²',
      });
    }

    const rDye = weightedDyeingRate(input.colors, warnings);
    trace.push({
      id: 'dye_weighted',
      group: 'fabric',
      label: 'Weighted Dyeing Rate',
      expression: 'Σ(q_c × r_c) / Σq_c',
      substituted:
        input.colors.length > 0 && input.orderQty > 0
          ? `(${input.colors.map((c) => `${c.qty}×${f(c.dyeingRatePerKg, 2)}`).join(' + ')}) / ${input.orderQty}`
          : `${f(rDye, 4)}`,
      result: round(rDye, 6),
      unit: '$/kg',
    });

    const fabrics: FabricConsumption[] = [];

    // Main fabric
    const mainNet = knitNetKgPerDz(areaMain, k.main.gsm);
    const mainFin = applyWastage(mainNet, k.cuttingWastagePct);
    const mainGrey = applyProcessLoss(mainFin, k.processLossPct, warnings);
    const mainRate = k.main.yarnRatePerKg + k.main.knittingRatePerKg + rDye;
    const mainCostDz = mainGrey * mainRate;

    trace.push(
      {
        id: 'kg_main_net',
        group: 'fabric',
        label: 'Main Fabric Net Weight',
        expression: 'A_main × GSM × 12 / 10⁷',
        substituted: `${f(areaMain, 2)} × ${k.main.gsm} × 12 / 10,000,000`,
        result: round(mainNet, 6),
        unit: 'kg/dz',
      },
      {
        id: 'kg_main_fin',
        group: 'fabric',
        label: 'Main Finished Weight',
        expression: 'C_net × (1 + w/100)',
        substituted: `${f(mainNet, 6)} × ${f(1 + pct(k.cuttingWastagePct), 4)}`,
        result: round(mainFin, 6),
        unit: 'kg/dz',
      },
      {
        id: 'kg_main_grey',
        group: 'fabric',
        label: 'Main Grey Booking Weight',
        expression: 'C_fin / (1 − p/100)',
        substituted: `${f(mainFin, 6)} / ${f(1 - pct(k.processLossPct), 4)}`,
        result: round(mainGrey, 6),
        unit: 'kg/dz',
      },
      {
        id: 'rate_main',
        group: 'fabric',
        label: 'Main Fabric All-In Rate',
        expression: 'r_yarn + r_knit + R_dye',
        substituted: `${f(k.main.yarnRatePerKg, 2)} + ${f(k.main.knittingRatePerKg, 2)} + ${f(rDye, 2)}`,
        result: round(mainRate, 6),
        unit: '$/kg',
      },
    );

    fabrics.push({
      role: 'main',
      netAreaCm2: round(areaMain, 6),
      gsm: k.main.gsm,
      netKgPerDz: round(mainNet, 6),
      finishedKgPerDz: round(mainFin, 6),
      greyKgPerDz: round(mainGrey, 6),
      ratePerKg: round(mainRate, 6),
      costPerDz: round(mainCostDz, 6),
    });

    // Bulk main booking per color
    for (const c of input.colors) {
      const dozens = c.qty / 12;
      const finQty = mainFin * dozens;
      const greyQty = mainGrey * dozens;
      bulkFabric.push({
        colorway: c.colorway,
        role: 'main',
        unit: 'kg',
        dozens: round(dozens, 6),
        finishedQty: round(finQty, 6),
        greyQty: round(greyQty, 6),
        bookingQty: ceilSafe(greyQty),
      });
    }

    let ribNet = 0;
    let ribFin = 0;
    let ribGrey = 0;
    let ribCostDz = 0;

    if (ribComponents.length > 0 && k.rib) {
      ribNet = knitNetKgPerDz(areaRib, k.rib.gsm);
      ribFin = applyWastage(ribNet, k.cuttingWastagePct);
      ribGrey = applyProcessLoss(ribFin, k.processLossPct, warnings);
      const ribRate = k.rib.yarnRatePerKg + k.rib.knittingRatePerKg + rDye;
      ribCostDz = ribGrey * ribRate;

      trace.push(
        {
          id: 'kg_rib_net',
          group: 'fabric',
          label: 'Rib Fabric Net Weight',
          expression: 'A_rib × GSM × 12 / 10⁷',
          substituted: `${f(areaRib, 2)} × ${k.rib.gsm} × 12 / 10,000,000`,
          result: round(ribNet, 6),
          unit: 'kg/dz',
        },
        {
          id: 'kg_rib_fin',
          group: 'fabric',
          label: 'Rib Finished Weight',
          expression: 'C_net × (1 + w/100)',
          substituted: `${f(ribNet, 6)} × ${f(1 + pct(k.cuttingWastagePct), 4)}`,
          result: round(ribFin, 6),
          unit: 'kg/dz',
        },
        {
          id: 'kg_rib_grey',
          group: 'fabric',
          label: 'Rib Grey Booking Weight',
          expression: 'C_fin / (1 − p/100)',
          substituted: `${f(ribFin, 6)} / ${f(1 - pct(k.processLossPct), 4)}`,
          result: round(ribGrey, 6),
          unit: 'kg/dz',
        },
        {
          id: 'rate_rib',
          group: 'fabric',
          label: 'Rib Fabric All-In Rate',
          expression: 'r_yarn + r_knit + R_dye',
          substituted: `${f(k.rib.yarnRatePerKg, 2)} + ${f(k.rib.knittingRatePerKg, 2)} + ${f(rDye, 2)}`,
          result: round(ribRate, 6),
          unit: '$/kg',
        },
      );

      fabrics.push({
        role: 'rib',
        netAreaCm2: round(areaRib, 6),
        gsm: k.rib.gsm,
        netKgPerDz: round(ribNet, 6),
        finishedKgPerDz: round(ribFin, 6),
        greyKgPerDz: round(ribGrey, 6),
        ratePerKg: round(ribRate, 6),
        costPerDz: round(ribCostDz, 6),
      });

      for (const c of input.colors) {
        const dozens = c.qty / 12;
        const finQty = ribFin * dozens;
        const greyQty = ribGrey * dozens;
        bulkFabric.push({
          colorway: c.colorway,
          role: 'rib',
          unit: 'kg',
          dozens: round(dozens, 6),
          finishedQty: round(finQty, 6),
          greyQty: round(greyQty, 6),
          bookingQty: ceilSafe(greyQty),
        });
      }
    }

    fabricPerDzRaw = mainCostDz + ribCostDz;

    trace.push({
      id: 'fabric_dz',
      group: 'fabric',
      label: 'Total Fabric Cost / dz',
      expression: 'Σ (C_grey × R_kg)',
      substituted:
        ribCostDz > 0
          ? `${f(mainCostDz, 4)} + ${f(ribCostDz, 4)}`
          : `${f(mainCostDz, 4)}`,
      result: round(fabricPerDzRaw, 6),
      unit: '$/dz',
    });

    knitResult = {
      shrinkFactor: round(sf, 6),
      fabrics,
      totalNetKgPerDz: round(mainNet + ribNet, 6),
      totalFinishedKgPerDz: round(mainFin + ribFin, 6),
      totalGreyKgPerDz: round(mainGrey + ribGrey, 6),
      weightedDyeingRatePerKg: round(rDye, 6),
    };
  } else if (input.garmentType === 'woven' && input.woven) {
    const w = input.woven;
    const res = wovenYdsPerDz(w, sf, warnings);
    fabricPerDzRaw = res.gross * w.fabricRatePerYd;

    if (res.areaIn2 !== null) {
      trace.push({
        id: 'woven_area',
        group: 'fabric',
        label: 'Woven Pattern Area (with SF)',
        expression: 'SF × Σ(n_i × L_i × W_i)',
        substituted: `${f(sf, 4)} × ${f(res.areaIn2 / sf, 2)}`,
        result: round(res.areaIn2, 6),
        unit: 'in²',
      });
    }

    trace.push(
      {
        id: 'woven_yds_net',
        group: 'fabric',
        label: 'Woven Net Consumption',
        expression:
          res.modeUsed === 'marker'
            ? '12 × (M_len / 36) / G'
            : '(12 × A / (W_u × E/100)) / 36',
        substituted:
          res.modeUsed === 'marker'
            ? `12 × (${f(w.markerLengthIn ?? 0, 2)} / 36) / ${w.garmentsPerMarker ?? 1}`
            : `(12 × ${f(res.areaIn2 ?? 0, 2)} / (${f(w.usableWidthIn, 2)} × ${f(pct(w.markerEfficiencyPct), 2)})) / 36`,
        result: round(res.net, 6),
        unit: 'yd/dz',
      },
      {
        id: 'woven_yds_gross',
        group: 'fabric',
        label: 'Woven Gross Consumption',
        expression: 'Y_net × (1 + w/100)',
        substituted: `${f(res.net, 6)} × ${f(1 + pct(w.wastagePct), 4)}`,
        result: round(res.gross, 6),
        unit: 'yd/dz',
      },
      {
        id: 'fabric_dz',
        group: 'fabric',
        label: 'Woven Fabric Cost / dz',
        expression: 'Y_gross × r_yd',
        substituted: `${f(res.gross, 6)} × ${f(w.fabricRatePerYd, 2)}`,
        result: round(fabricPerDzRaw, 6),
        unit: '$/dz',
      },
    );

    for (const c of input.colors) {
      const dozens = c.qty / 12;
      const yds = res.gross * dozens;
      bulkFabric.push({
        colorway: c.colorway,
        role: 'woven',
        unit: 'yd',
        dozens: round(dozens, 6),
        finishedQty: round(yds, 6),
        greyQty: null,
        bookingQty: ceilSafe(yds),
      });
    }

    wovenResult = {
      mode: res.modeUsed,
      totalPieceAreaIn2: res.areaIn2 !== null ? round(res.areaIn2, 6) : null,
      ydsPerDzNet: round(res.net, 6),
      ydsPerDzGross: round(res.gross, 6),
      ydsPerPc: round(res.gross / 12, 6),
      fabricCostPerDz: round(fabricPerDzRaw, 6),
    };
  }

  // Thread
  const threadNet = threadMetersPerPc(input.thread.seams);
  const threadGross = applyWastage(threadNet, input.thread.wastagePct);
  const coneLengthM =
    input.thread.coneLengthM > 0
      ? input.thread.coneLengthM
      : DEFAULT_CONE_LENGTH_M;
  const threadCostPc = (threadGross / coneLengthM) * input.thread.conePrice;
  const conesByColor = input.colors.map((c) => ({
    colorway: c.colorway,
    cones: ceilSafe((c.qty * threadGross) / coneLengthM),
  }));
  const totalCones = conesByColor.reduce((s, c) => s + c.cones, 0);

  trace.push(
    {
      id: 'thread_net',
      group: 'thread',
      label: 'Net Sewing Thread',
      expression: 'Σ (ℓ_s / 100 × k_stitch)',
      substituted: `${input.thread.seams.length} seams`,
      result: round(threadNet, 6),
      unit: 'm/pc',
    },
    {
      id: 'thread_gross',
      group: 'thread',
      label: 'Gross Sewing Thread',
      expression: 'T_net × (1 + t/100)',
      substituted: `${f(threadNet, 2)} × ${f(1 + pct(input.thread.wastagePct), 4)}`,
      result: round(threadGross, 6),
      unit: 'm/pc',
    },
    {
      id: 'thread_pc',
      group: 'thread',
      label: 'Thread Cost / pc',
      expression: '(T_gross / L_cone) × P_cone',
      substituted: `(${f(threadGross, 3)} / ${coneLengthM}) × ${f(input.thread.conePrice, 2)}`,
      result: round(threadCostPc, 6),
      unit: '$/pc',
    },
  );

  // Trims BOM
  let trimsLinesCostPcRaw = 0;
  const trimsBom: TrimBomLineResult[] = input.trims.map((line) => {
    const unitCostPerPc =
      line.piecesPerPurchaseUnit > 0
        ? line.unitPrice / line.piecesPerPurchaseUnit
        : 0;
    const costPerPc = trimLineCostPerPc(line);
    trimsLinesCostPcRaw += costPerPc;
    const bulk = splitBulk(line, input);
    const totalQty = bulk.reduce((s, b) => s + b.qty, 0);
    const purchaseQty = ceilSafe(totalQty / line.piecesPerPurchaseUnit);

    return {
      lineId: line.lineId,
      name: line.name,
      category: line.category,
      consumptionPerPc: line.consumptionPerPc,
      wastagePct: line.wastagePct,
      unitCostPerPc: round(unitCostPerPc, 6),
      costPerPc: round(costPerPc, 6),
      bulk,
      totalQty,
      purchaseUnit: line.purchaseUnit,
      purchaseQty,
    };
  });

  // Cartons
  const ppc = input.packing.pcsPerCarton > 0 ? input.packing.pcsPerCarton : 24;
  const cartonCostPc =
    (input.packing.cartonPrice / ppc) *
    (1 + pct(input.packing.cartonWastagePct));
  const cartonsByColor = input.colors.map((c) => ({
    colorway: c.colorway,
    cartons: ceilSafe(c.qty / ppc),
  }));
  const totalCartons = cartonsByColor.reduce((s, c) => s + c.cartons, 0);

  const trimsTotalPcRaw = trimsLinesCostPcRaw + threadCostPc + cartonCostPc;
  const trimsPerDzRaw = 12 * trimsTotalPcRaw;

  trace.push(
    {
      id: 'trims_pc',
      group: 'trims',
      label: 'Trims Lines Cost / pc',
      expression: 'Σ (c × u × (1 + w/100))',
      substituted: `${trimsBom.length} lines`,
      result: round(trimsLinesCostPcRaw, 6),
      unit: '$/pc',
    },
    {
      id: 'carton_pc',
      group: 'trims',
      label: 'Master Carton Cost / pc',
      expression: '(P_carton / ppc) × (1 + w_ctn/100)',
      substituted: `(${f(input.packing.cartonPrice, 2)} / ${ppc}) × ${f(1 + pct(input.packing.cartonWastagePct), 4)}`,
      result: round(cartonCostPc, 6),
      unit: '$/pc',
    },
  );

  // Decoration
  const decoPerPcRaw = input.decorations.reduce((s, d) => s + d.costPerPc, 0);
  const decorationPerDzRaw = 12 * decoPerPcRaw;

  trace.push({
    id: 'deco_pc',
    group: 'trims',
    label: 'Wash / Print / Embroidery / pc',
    expression: 'Σ decoration_cost_pc',
    substituted:
      input.decorations.length > 0
        ? input.decorations.map((d) => f(d.costPerPc, 4)).join(' + ')
        : '0',
    result: round(decoPerPcRaw, 6),
    unit: '$/pc',
  });

  // FOB Build-Up
  const cmPerDzRaw = input.cmPerDz;
  const subtotalPerDzRaw =
    fabricPerDzRaw + trimsPerDzRaw + decorationPerDzRaw + cmPerDzRaw;
  const commercialPerDzRaw = subtotalPerDzRaw * pct(input.commercialPct);
  const totalCostPerDzRaw = subtotalPerDzRaw + commercialPerDzRaw;
  const marginPerDzRaw = totalCostPerDzRaw * pct(input.marginPct);
  const fobPerDzRaw = totalCostPerDzRaw + marginPerDzRaw;
  const fobPerPcRaw = fobPerDzRaw / 12;
  const totalOrderValueRaw = fobPerPcRaw * input.orderQty;

  trace.push(
    {
      id: 'subtotal',
      group: 'fob',
      label: 'Manufacturing Subtotal / dz',
      expression: 'Fabric + Trims + Deco + CM',
      substituted: `${f(fabricPerDzRaw, 4)} + ${f(trimsPerDzRaw, 4)} + ${f(decorationPerDzRaw, 4)} + ${f(cmPerDzRaw, 2)}`,
      result: round(subtotalPerDzRaw, 6),
      unit: '$/dz',
    },
    {
      id: 'commercial',
      group: 'fob',
      label: `Commercial & LC (${input.commercialPct}%)`,
      expression: 'Subtotal × c/100',
      substituted: `${f(subtotalPerDzRaw, 4)} × ${f(pct(input.commercialPct), 4)}`,
      result: round(commercialPerDzRaw, 6),
      unit: '$/dz',
    },
    {
      id: 'total_cost',
      group: 'fob',
      label: 'Total Cost / dz',
      expression: 'Subtotal + Commercial',
      substituted: `${f(subtotalPerDzRaw, 4)} + ${f(commercialPerDzRaw, 4)}`,
      result: round(totalCostPerDzRaw, 6),
      unit: '$/dz',
    },
    {
      id: 'margin',
      group: 'fob',
      label: `Factory Margin (${input.marginPct}% markup)`,
      expression: 'TotalCost × m/100',
      substituted: `${f(totalCostPerDzRaw, 4)} × ${f(pct(input.marginPct), 4)}`,
      result: round(marginPerDzRaw, 6),
      unit: '$/dz',
    },
    {
      id: 'fob_dz',
      group: 'fob',
      label: 'FOB Price / dz',
      expression: 'TotalCost + Margin',
      substituted: `${f(totalCostPerDzRaw, 4)} + ${f(marginPerDzRaw, 4)}`,
      result: round(fobPerDzRaw, 6),
      unit: '$/dz',
    },
    {
      id: 'fob_pc',
      group: 'fob',
      label: 'FOB Price / pc',
      expression: 'FOB_dz / 12',
      substituted: `${f(fobPerDzRaw, 6)} / 12`,
      result: round(fobPerPcRaw, 6),
      unit: '$/pc',
    },
  );

  const share = (v: number) =>
    fobPerDzRaw > 0 ? round((v / fobPerDzRaw) * 100, 2) : 0;

  return {
    blocked: false,
    blockers: [],
    isProvisional: input.provisional,
    knit: knitResult,
    woven: wovenResult,
    bulkFabric,
    thread: {
      netMetersPerPc: round(threadNet, 6),
      grossMetersPerPc: round(threadGross, 6),
      costPerPc: round(threadCostPc, 6),
      conesByColor,
      totalCones,
    },
    trimsBom,
    cartons: {
      byColor: cartonsByColor,
      total: totalCartons,
      costPerPc: round(cartonCostPc, 6),
    },
    cost: {
      fabricPerDz: round(fabricPerDzRaw, 6),
      trimsPerDz: round(trimsPerDzRaw, 6),
      decorationPerDz: round(decorationPerDzRaw, 6),
      cmPerDz: round(cmPerDzRaw, 6),
      subtotalPerDz: round(subtotalPerDzRaw, 6),
      commercialPerDz: round(commercialPerDzRaw, 6),
      totalCostPerDz: round(totalCostPerDzRaw, 6),
      marginPerDz: round(marginPerDzRaw, 6),
      fobPerDz: round(fobPerDzRaw, 6),
      fobPerPc: round(fobPerPcRaw, 6),
      totalOrderValue: round(totalOrderValueRaw, 2),
    },
    breakdownPct: {
      fabric: share(fabricPerDzRaw),
      trims: share(trimsPerDzRaw),
      decoration: share(decorationPerDzRaw),
      cm: share(cmPerDzRaw),
      commercial: share(commercialPerDzRaw),
      margin: share(marginPerDzRaw),
    },
    trace,
    warnings,
    computedAt,
  };
}
