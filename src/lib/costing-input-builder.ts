import type {
  ColorQty,
  CostingInput,
  CostingParams,
  RateSnapshot,
  RateUnit,
  TrimCostLine,
  TrimLineParam,
} from '@/types/costing';
import type { RateCardRecord } from '@/types/db';
import type { MissingField } from '@/types/gaps';
import type { ExtractedTechPack, PomKey, Trim, TrimCategory } from '@/types/techpack';
import { buildComponents } from './component-templates';
import {
  CARTON_WASTAGE_PCT,
  DEFAULT_CONE_LENGTH_M,
  DEFAULT_PARAMS,
  DEFAULT_SEAMS,
  deriveShadeDepth,
  GSM_FALLBACKS,
  GSM_SANE_RANGE,
  PIECES_PER_UNIT,
  THREAD_CONE_LENGTH_M,
  TRIM_WASTAGE_BY_CATEGORY,
} from './constants';
import { applyOverrides } from './gap-radar';
import { round } from './numbers';
import { toCm, toIn } from './units';

/** Creates an immutable snapshot of active rate cards for a style. */
export function snapshotRates(rates: RateCardRecord[], now: string): RateSnapshot {
  const entries: RateSnapshot['entries'] = {};
  for (const r of rates) {
    if (!r.isActive) continue;
    entries[r.rateKey] = {
      rateKey: r.rateKey,
      itemName: r.itemName,
      category: r.category,
      unit: r.unit,
      unitPrice: r.unitPrice,
    };
  }
  return { takenAt: now, entries };
}

function parsePolyesterPct(composition: string | null): number {
  if (!composition) return 0;
  const m = /(\d+(?:\.\d+)?)\s*%?\s*(?:recycled\s+)?poly/i.exec(composition);
  if (m) return Number(m[1]);
  // Handle shorthand like "60/40 cotton/poly" or "65/35 CVC"
  const slash = /(\d+)\s*\/\s*(\d+).*poly/i.exec(composition);
  if (slash) return Number(slash[2]);
  return 0;
}

export function resolveButtonRateKey(
  sizeStr: string | null,
  snapshot: RateSnapshot,
  warnings?: string[],
): string | null {
  const available: Array<{ ligne: number; key: string }> = [];
  for (const key of Object.keys(snapshot.entries)) {
    const m = /^button_poly_4h_(\d+)l$/.exec(key);
    if (m) available.push({ ligne: Number(m[1]), key });
  }
  available.sort((a, b) => a.ligne - b.ligne);
  if (available.length === 0) return null;

  const requestedMatch = sizeStr ? /(\d{2})\s*l/i.exec(sizeStr) : null;
  const requested = requestedMatch ? Number(requestedMatch[1]) : 18;

  const exact = available.find((a) => a.ligne === requested);
  if (exact) return exact.key;

  const nextLarger = available.find((a) => a.ligne >= requested);
  const chosen = nextLarger ?? available[available.length - 1];
  if (warnings) {
    warnings.push(
      `Exact button rate for ${requested}L not in snapshot — used ${chosen.ligne}L (${chosen.key})`,
    );
  }
  return chosen.key;
}

export function resolveTrimRateKey(
  trim: Trim,
  snapshot: RateSnapshot,
  warnings?: string[],
): string | null {
  switch (trim.category) {
    case 'main_label':
      return 'label_main_woven';
    case 'care_label':
      return 'label_care_printed';
    case 'size_label':
      return 'label_size_woven';
    case 'hangtag':
      return 'hangtag_with_string';
    case 'polybag':
      return 'polybag_ldpe_printed';
    case 'sticker':
      return 'sticker_barcode';
    case 'button':
      return resolveButtonRateKey(trim.size, snapshot, warnings);
    case 'zipper': {
      const mat = `${trim.material ?? ''} ${trim.description ?? ''} ${trim.name}`.toLowerCase();
      return /metal|brass/.test(mat)
        ? 'zipper_metal_no4_ybrass'
        : 'zipper_nylon_no3_closed';
    }
    default:
      return null;
  }
}

function defaultSplitBy(category: TrimCategory): TrimCostLine['splitBy'] {
  switch (category) {
    case 'size_label':
      return 'size';
    case 'button':
    case 'zipper':
      return 'color';
    case 'sticker':
      return 'color_size';
    default:
      return 'none';
  }
}

function paramFromSnapshot(
  snapshot: RateSnapshot,
  key: string,
  fallback: number,
): number {
  const entry = snapshot.entries[key];
  return entry ? entry.unitPrice : fallback;
}

export function createDefaultCostingParams(
  tp: ExtractedTechPack,
  rates: RateCardRecord[],
  now: string,
): CostingParams {
  const snapshot = snapshotRates(rates, now);
  const mainFabric = tp.fabrics.find((f) => f.role === 'main');
  const ribFabric = tp.fabrics.find((f) => f.role === 'rib');

  // Knit main yarn selection
  const polyPct = parsePolyesterPct(mainFabric?.composition ?? null);
  const mainGsm =
    mainFabric?.gsm ??
    GSM_FALLBACKS[mainFabric?.construction ?? 'other'] ??
    180;

  let mainYarnRateKey = 'yarn_cotton_combed_30s';
  if (polyPct >= 35) {
    mainYarnRateKey = 'yarn_cvc_60_40_30s';
  } else if (mainGsm >= 200) {
    mainYarnRateKey = 'yarn_cotton_combed_24s';
  }

  // Knit main knitting rate
  let mainKnittingRateKey = 'knitting_single_jersey';
  switch (mainFabric?.construction) {
    case 'pique':
      mainKnittingRateKey = 'knitting_pique';
      break;
    case 'rib_1x1':
    case 'rib_2x2':
      mainKnittingRateKey = 'knitting_rib_1x1';
      break;
    case 'fleece':
    case 'french_terry':
      mainKnittingRateKey = 'knitting_fleece_3t';
      break;
    case 'single_jersey':
    default:
      mainKnittingRateKey = 'knitting_single_jersey';
      break;
  }

  // Rib rate keys if template or fabric uses rib
  const hasRib =
    Boolean(ribFabric) ||
    ['polo', 'tshirt', 'sweatshirt', 'hoodie'].includes(tp.meta.productCategory);

  // Woven fabric rate
  let wovenFabricRateKey = 'fabric_woven_oxford_40s';
  if (
    mainFabric?.construction === 'twill' ||
    mainFabric?.construction === 'denim' ||
    mainFabric?.construction === 'canvas'
  ) {
    wovenFabricRateKey = 'fabric_woven_twill_stretch';
  }

  // CM rate key
  let cmRateKey = tp.meta.garmentType === 'knit' ? 'cm_knit_tshirt' : 'cm_woven_shirt';
  switch (tp.meta.productCategory) {
    case 'polo':
      cmRateKey = 'cm_knit_polo';
      break;
    case 'tshirt':
    case 'sweatshirt':
    case 'hoodie':
      cmRateKey = 'cm_knit_tshirt';
      break;
    case 'shirt':
    case 'jacket':
    case 'dress':
      cmRateKey = 'cm_woven_shirt';
      break;
    case 'trouser':
    case 'shorts':
      cmRateKey = 'cm_woven_trouser';
      break;
    default:
      cmRateKey = tp.meta.garmentType === 'knit' ? 'cm_knit_tshirt' : 'cm_woven_shirt';
      break;
  }

  const trimsWastagePct = paramFromSnapshot(
    snapshot,
    'param_trims_wastage',
    DEFAULT_PARAMS.trimsWastagePct,
  );

  // Build trimLines excluding thread & carton (handled separately)
  const trimLines: TrimLineParam[] = [];
  tp.trims.forEach((trim, idx) => {
    if (trim.category === 'thread' || trim.category === 'carton') return;
    trimLines.push({
      lineId: `${trim.category}:${idx}`,
      rateKey: resolveTrimRateKey(trim, snapshot),
      rateKeyLocked: false,
      consumptionPerPc: trim.quantityPerGarment ?? 1,
      wastagePct: TRIM_WASTAGE_BY_CATEGORY[trim.category] ?? trimsWastagePct,
      included: true,
    });
  });

  return {
    rateSnapshot: snapshot,
    baseSize: tp.measurements.baseSize,
    knit: {
      allowancesCm: { ...DEFAULT_PARAMS.knitAllowancesCm },
      cuttingWastagePct: paramFromSnapshot(
        snapshot,
        'param_cutting_wastage_knit',
        DEFAULT_PARAMS.cuttingWastagePctKnit,
      ),
      processLossPct: paramFromSnapshot(
        snapshot,
        'param_process_loss_knit',
        DEFAULT_PARAMS.processLossPctKnit,
      ),
      mainGsmOverride: null,
      ribGsmOverride: null,
      mainYarnRateKey,
      mainKnittingRateKey,
      ribYarnRateKey: hasRib ? 'yarn_cotton_spandex_rib' : null,
      ribKnittingRateKey: hasRib ? 'knitting_rib_1x1' : null,
    },
    woven: {
      mode: 'estimate',
      allowancesIn: { ...DEFAULT_PARAMS.wovenAllowancesIn },
      usableWidthInOverride: null,
      markerEfficiencyPct: paramFromSnapshot(
        snapshot,
        'param_marker_efficiency_woven',
        DEFAULT_PARAMS.markerEfficiencyPctWoven,
      ),
      markerLengthIn: null,
      garmentsPerMarker: null,
      wastagePct: paramFromSnapshot(
        snapshot,
        'param_wastage_woven',
        DEFAULT_PARAMS.wastagePctWoven,
      ),
      fabricRateKey: wovenFabricRateKey,
    },
    trimsWastagePct,
    threadWastagePct: paramFromSnapshot(
      snapshot,
      'param_thread_wastage',
      DEFAULT_PARAMS.threadWastagePct,
    ),
    trimLines,
    cmRateKey,
    cmPerDzOverride: null,
    commercialPct: paramFromSnapshot(
      snapshot,
      'param_commercial_pct',
      DEFAULT_PARAMS.commercialPct,
    ),
    marginPct: paramFromSnapshot(
      snapshot,
      'param_margin_pct',
      DEFAULT_PARAMS.marginPct,
    ),
  };
}

export function buildCostingInput(args: {
  techPack: ExtractedTechPack;
  missingFields: MissingField[];
  params: CostingParams;
}): CostingInput {
  const { techPack, missingFields, params } = args;
  const warnings: string[] = [];
  const blockers: string[] = [];
  const snapshot = params.rateSnapshot;

  const ratePrice = (key: string | null | undefined, label?: string): number => {
    if (!key) return 0;
    const entry = snapshot.entries[key];
    if (!entry) {
      warnings.push(`Rate "${key}"${label ? ` (${label})` : ''} not in snapshot`);
      return 0;
    }
    return entry.unitPrice;
  };

  // 1. Apply HITL overrides & costing fallbacks
  const [tp, fallbacksUsed] = applyOverrides(techPack, missingFields);

  // 2. Base size
  const sizes = tp.measurements.sizes;
  let baseSize = params.baseSize ?? tp.measurements.baseSize;
  if (!baseSize || (sizes.length > 0 && !sizes.includes(baseSize))) {
    baseSize = sizes.length > 0 ? sizes[Math.floor((sizes.length - 1) / 2)] : '';
  }
  if (sizes.length === 0 || !baseSize) {
    blockers.push('No size columns in measurement chart');
  }

  // 3 & 4. POM reader converted to engine units (knit -> cm, woven -> inch)
  const chartUnit = tp.measurements.unit;
  const rawPom = (key: PomKey): number | null => {
    if (!baseSize) return null;
    const pt = tp.measurements.points.find((p) => p.key === key);
    if (!pt) return null;
    const v = pt.values[baseSize];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };

  const toEngine = (v: number): number =>
    tp.meta.garmentType === 'knit' ? toCm(v, chartUnit) : toIn(v, chartUnit);

  const pom = (key: PomKey): number | null => {
    let v = rawPom(key);
    if (v === null) {
      if (key === 'half_chest') {
        const full = rawPom('chest_circumference');
        if (full !== null) v = full / 2;
      } else if (key === 'half_bicep') {
        const full = rawPom('bicep_circumference');
        if (full !== null) v = full / 2;
      } else if (key === 'half_sleeve_opening') {
        const full = rawPom('sleeve_opening_circumference');
        if (full !== null) v = full / 2;
      } else if (key === 'sleeve_length') {
        const cb = rawPom('sleeve_length_cb');
        const sh = rawPom('shoulder_width');
        if (cb !== null && sh !== null) v = cb - sh / 2;
      }
    }
    return v === null ? null : toEngine(v);
  };

  // 5. Build components / pieces
  const allowances =
    tp.meta.garmentType === 'knit'
      ? params.knit.allowancesCm
      : params.woven.allowancesIn;

  const built = buildComponents(
    tp.meta.productCategory,
    tp.meta.garmentType,
    pom,
    allowances,
    warnings,
    blockers,
  );

  // 6 & 7. Colors and order quantity
  const breakdownByColor = new Map<string, number>();
  for (const row of tp.orderQuantities.breakdown) {
    const k = row.colorway.toLowerCase();
    breakdownByColor.set(k, (breakdownByColor.get(k) ?? 0) + row.qty);
  }

  const colors: ColorQty[] = [];
  for (const cw of tp.colorways) {
    const shadeDepth = deriveShadeDepth({
      name: cw.name,
      pantone: cw.pantone,
      shadeDepth: cw.shadeDepth,
    });
    const dyeingKey = `dyeing_${shadeDepth}`;
    const qty = cw.orderQty ?? breakdownByColor.get(cw.name.toLowerCase()) ?? 0;
    colors.push({
      colorway: cw.name,
      qty: Math.max(0, Math.round(qty)),
      shadeDepth,
      dyeingRatePerKg: ratePrice(dyeingKey, `dyeing ${shadeDepth}`),
    });
  }

  let orderQty = colors.reduce((s, c) => s + c.qty, 0);
  if (colors.length === 0 && (tp.orderQuantities.totalQty ?? 0) > 0) {
    orderQty = Math.round(tp.orderQuantities.totalQty ?? 0);
    colors.push({
      colorway: 'All colours',
      qty: orderQty,
      shadeDepth: 'medium',
      dyeingRatePerKg: ratePrice('dyeing_medium', 'dyeing medium'),
    });
  } else if (orderQty === 0 && (tp.orderQuantities.totalQty ?? 0) > 0) {
    orderQty = Math.round(tp.orderQuantities.totalQty ?? 0);
  }

  if (orderQty === 0) {
    warnings.push('Order quantity unknown — bulk quantities are zero');
  }

  // 8. Shrinkage
  const shrinkageGap = missingFields.find((f) => f.fieldKey === 'shrinkage');
  const shrinkage = {
    lengthPct: Math.max(0, tp.shrinkage.lengthPct ?? 0),
    widthPct: Math.max(0, tp.shrinkage.widthPct ?? 0),
    isFallback: shrinkageGap ? shrinkageGap.status === 'open' : false,
  };

  // Knit vs Woven fabric inputs
  const mainFabric = tp.fabrics.find((f) => f.role === 'main');
  const ribFabric = tp.fabrics.find((f) => f.role === 'rib');

  let mainGsmIsFallback = false;
  let knitInput: CostingInput['knit'] = null;
  let wovenInput: CostingInput['woven'] = null;

  if (tp.meta.garmentType === 'knit') {
    const mainConstruction = mainFabric?.construction ?? 'other';
    // Check if main fabric GSM came from fallback (either null in original techpack + no override, or null after applyOverrides)
    const origMainFabric = techPack.fabrics.find((f) => f.role === 'main');
    const gsmGap = missingFields.find((f) => f.fieldKey === 'fabric_gsm');
    const gsmOverridden =
      params.knit.mainGsmOverride !== null || gsmGap?.status === 'overridden';

    let mainGsm: number;
    if (params.knit.mainGsmOverride !== null) {
      mainGsm = params.knit.mainGsmOverride;
    } else if (origMainFabric?.gsm !== null && origMainFabric?.gsm !== undefined) {
      mainGsm = origMainFabric.gsm;
    } else if (gsmOverridden && mainFabric?.gsm !== null && mainFabric?.gsm !== undefined) {
      mainGsm = mainFabric.gsm;
    } else {
      mainGsm = GSM_FALLBACKS[mainConstruction] ?? 180;
      mainGsmIsFallback = true;
      warnings.push(
        `Main fabric GSM missing — using construction default ${mainGsm} GSM`,
      );
    }

    if (mainGsm < GSM_SANE_RANGE.min || mainGsm > GSM_SANE_RANGE.max) {
      warnings.push(`GSM ${mainGsm} outside 80–600 — verify extraction`);
    }

    const components = built.knit ?? [];
    const hasRibComponents = components.some((c) => c.fabric === 'rib');
    let ribInput: NonNullable<CostingInput['knit']>['rib'] = null;
    if (hasRibComponents) {
      const ribConstruction = ribFabric?.construction ?? 'rib_1x1';
      let ribGsmIsFallback = false;
      let ribGsm: number;
      if (params.knit.ribGsmOverride !== null) {
        ribGsm = params.knit.ribGsmOverride;
      } else if (ribFabric?.gsm !== null && ribFabric?.gsm !== undefined) {
        ribGsm = ribFabric.gsm;
      } else {
        ribGsm = GSM_FALLBACKS[ribConstruction] ?? GSM_FALLBACKS.rib_1x1;
        ribGsmIsFallback = true;
        warnings.push(`Rib fabric GSM missing — using default ${ribGsm} GSM`);
      }

      ribInput = {
        gsm: ribGsm,
        gsmIsFallback: ribGsmIsFallback,
        yarnRatePerKg: ratePrice(
          params.knit.ribYarnRateKey ?? 'yarn_cotton_spandex_rib',
          'rib yarn',
        ),
        knittingRatePerKg: ratePrice(
          params.knit.ribKnittingRateKey ?? 'knitting_rib_1x1',
          'rib knitting',
        ),
      };
    }

    if (
      mainFabric?.construction &&
      !['single_jersey', 'pique', 'rib_1x1', 'rib_2x2', 'fleece', 'french_terry'].includes(
        mainFabric.construction,
      ) &&
      params.knit.mainKnittingRateKey === 'knitting_single_jersey'
    ) {
      warnings.push(
        `No dedicated knitting rate for "${mainFabric.construction}" — using single jersey rate`,
      );
    }

    knitInput = {
      components,
      main: {
        gsm: mainGsm,
        gsmIsFallback: mainGsmIsFallback,
        yarnRatePerKg: ratePrice(params.knit.mainYarnRateKey, 'main yarn'),
        knittingRatePerKg: ratePrice(params.knit.mainKnittingRateKey, 'main knitting'),
      },
      rib: ribInput,
      cuttingWastagePct: params.knit.cuttingWastagePct,
      processLossPct: params.knit.processLossPct,
    };
  } else {
    // Woven
    let usableWidthIn: number;
    if (params.woven.usableWidthInOverride !== null) {
      usableWidthIn = params.woven.usableWidthInOverride;
    } else if (mainFabric?.usableWidth !== null && mainFabric?.usableWidth !== undefined) {
      usableWidthIn = round(
        toIn(mainFabric.usableWidth, mainFabric.usableWidthUnit ?? 'cm'),
        4,
      );
    } else {
      usableWidthIn = DEFAULT_PARAMS.defaultUsableWidthIn;
      warnings.push(
        `Woven usable width missing — using default ${DEFAULT_PARAMS.defaultUsableWidthIn}"`,
      );
    }

    if (
      mainFabric?.construction &&
      !['oxford', 'poplin', 'twill', 'denim', 'canvas'].includes(mainFabric.construction)
    ) {
      warnings.push(
        `No dedicated woven fabric rate for "${mainFabric.construction}" — using ${params.woven.fabricRateKey}`,
      );
    }

    wovenInput = {
      mode: params.woven.mode,
      pieces: built.woven ?? [],
      usableWidthIn,
      markerEfficiencyPct: params.woven.markerEfficiencyPct,
      markerLengthIn: params.woven.markerLengthIn,
      garmentsPerMarker: params.woven.garmentsPerMarker,
      wastagePct: params.woven.wastagePct,
      fabricRatePerYd: ratePrice(params.woven.fabricRateKey, 'woven fabric'),
    };
  }

  // 9. Packing
  const packingGap = missingFields.find((f) => f.fieldKey === 'packing_ratio');
  let pcsPerCarton = tp.packing.pcsPerCarton ?? 24;
  if (!Number.isFinite(pcsPerCarton) || pcsPerCarton <= 0) {
    warnings.push('Invalid pcsPerCarton (<= 0) — substituted 24 pcs/carton');
    pcsPerCarton = 24;
  }
  const packing = {
    pcsPerCarton: Math.round(pcsPerCarton),
    isFallback: packingGap ? packingGap.status === 'open' : false,
    ratioType: tp.packing.ratioType ?? ('solid' as const),
    cartonPrice: ratePrice('carton_5ply_export', 'master carton'),
    cartonWastagePct: CARTON_WASTAGE_PCT,
  };

  // 10. Seams & Thread
  const validSeams = tp.seams
    .filter((s) => s.length !== null && Number.isFinite(s.length) && s.length > 0)
    .map((s) => ({
      name: s.name,
      stitchClass: s.stitchClass,
      lengthCm: toCm(s.length as number, s.lengthUnit ?? 'cm'),
    }));

  let seams = validSeams;
  if (seams.length === 0) {
    const cat = tp.meta.productCategory;
    const templateKey =
      cat === 'other'
        ? tp.meta.garmentType === 'knit'
          ? 'tshirt'
          : 'shirt'
        : cat;
    seams = DEFAULT_SEAMS[templateKey] ?? DEFAULT_SEAMS.tshirt;
    warnings.push(`Seam lengths not in tech pack — using ${templateKey} template`);
  }

  const threadRateKey = 'thread_spun_poly_40_2_4000m';
  const thread = {
    seams,
    wastagePct: params.threadWastagePct,
    coneLengthM: THREAD_CONE_LENGTH_M[threadRateKey] ?? DEFAULT_CONE_LENGTH_M,
    conePrice: ratePrice(threadRateKey, 'sewing thread'),
    rateKey: snapshot.entries[threadRateKey] ? threadRateKey : null,
  };

  // 11. Trims lines (sync with tp.trims while honoring params.trimLines edits/locks)
  const trimParamById = new Map<string, TrimLineParam>(
    params.trimLines.map((l) => [l.lineId, l]),
  );
  const trims: TrimCostLine[] = [];

  tp.trims.forEach((trim, idx) => {
    if (trim.category === 'thread' || trim.category === 'carton') return;
    const lineId = `${trim.category}:${idx}`;
    const paramLine = trimParamById.get(lineId);
    if (paramLine && !paramLine.included) return;

    const rateKey = paramLine?.rateKeyLocked
      ? paramLine.rateKey
      : trim.category === 'button'
        ? resolveButtonRateKey(trim.size, snapshot, warnings)
        : (paramLine?.rateKey ?? resolveTrimRateKey(trim, snapshot, warnings));

    const rateEntry = rateKey ? snapshot.entries[rateKey] : undefined;
    if (!rateKey || !rateEntry) {
      warnings.push(`No rate card entry for "${trim.name}" — excluded from FOB`);
    }

    const purchaseUnit: RateUnit = rateEntry?.unit ?? 'pc';
    const piecesPerPurchaseUnit =
      purchaseUnit in PIECES_PER_UNIT
        ? PIECES_PER_UNIT[purchaseUnit as keyof typeof PIECES_PER_UNIT]
        : 1;

    trims.push({
      lineId,
      name: trim.name,
      category: trim.category,
      rateKey: rateEntry ? rateKey : null,
      consumptionPerPc: paramLine?.consumptionPerPc ?? trim.quantityPerGarment ?? 1,
      purchaseUnit,
      unitPrice: rateEntry?.unitPrice ?? 0,
      piecesPerPurchaseUnit,
      wastagePct:
        paramLine?.wastagePct ??
        TRIM_WASTAGE_BY_CATEGORY[trim.category] ??
        params.trimsWastagePct,
      splitBy: defaultSplitBy(trim.category),
    });
  });

  // 12. Decorations
  const decorations = tp.decorations.map((dec) => {
    if (dec.type === 'embroidery') {
      const ratePer1k = ratePrice('embroidery_per_1000_stitches', 'embroidery');
      const stitches = dec.stitchCount ?? DEFAULT_PARAMS.defaultEmbroideryStitches;
      if (dec.stitchCount === null) {
        warnings.push(
          `Embroidery stitch count missing for "${dec.description}" — assumed ${DEFAULT_PARAMS.defaultEmbroideryStitches} stitches`,
        );
      }
      return {
        name: dec.description,
        type: dec.type,
        costPerPc: (stitches / 1000) * ratePer1k,
        basis: `${stitches.toLocaleString('en-US')} stitches × $${ratePer1k}/1k`,
      };
    }
    if (dec.type === 'print') {
      const pRate = ratePrice('print_pigment_chest_a4', 'screen print');
      return {
        name: dec.description,
        type: dec.type,
        costPerPc: pRate,
        basis: 'A4 screen print rate',
      };
    }
    const wRate = ratePrice('wash_enzyme_softener', 'garment wash');
    return {
      name: dec.description,
      type: dec.type,
      costPerPc: wRate,
      basis: 'Enzyme softener wash rate',
    };
  });

  // 13. CM
  const cmPerDz = params.cmPerDzOverride ?? ratePrice(params.cmRateKey, 'CM');

  // Provisional flag: true iff any critical fallback is in use or main knit GSM fallback is active
  const provisional =
    fallbacksUsed.some((f) => f.severity === 'critical') || mainGsmIsFallback;

  return {
    garmentType: tp.meta.garmentType,
    orderQty,
    colors,
    sizeBreakdown: tp.orderQuantities.breakdown,
    shrinkage,
    baseSize,
    provisional,
    knit: knitInput,
    woven: wovenInput,
    thread,
    trims,
    packing,
    decorations,
    cmPerDz,
    commercialPct: params.commercialPct,
    marginPct: params.marginPct,
    warnings,
    blockers,
  };
}
