import {
  ExtractedTechPackSchema,
  type ExtractedTechPack,
  type GeminiTechPack,
  type MeasurementPoint,
} from '@/types/techpack';
import { deriveShadeDepth, SIZE_ALIASES, SIZE_ORDER } from './constants';
import { round } from './numbers';
import { parseMeasurement, toCm } from './units';

const NUMERIC_KEYS = new Set([
  'gsm',
  'usableWidth',
  'orderQty',
  'totalQty',
  'qty',
  'tolerance',
  'value',
  'quantityPerGarment',
  'length',
  'stitchCount',
  'colors',
  'pcsPerPolybag',
  'pcsPerCarton',
  'lengthPct',
  'widthPct',
  'pageCount',
]);

const INT_KEYS = new Set([
  'qty',
  'totalQty',
  'orderQty',
  'pcsPerCarton',
  'stitchCount',
  'pageCount',
  'sourcePage',
]);

const ENUM_ALLOWED: Record<string, { allowed: Set<string>; fallback: string | null }> = {
  garmentType: { allowed: new Set(['knit', 'woven']), fallback: 'knit' },
  productCategory: {
    allowed: new Set([
      'polo',
      'tshirt',
      'sweatshirt',
      'hoodie',
      'shirt',
      'trouser',
      'shorts',
      'jacket',
      'dress',
      'other',
    ]),
    fallback: 'other',
  },
  gender: { allowed: new Set(['men', 'women', 'unisex', 'boys', 'girls']), fallback: null },
  role: {
    allowed: new Set(['main', 'rib', 'contrast', 'lining', 'pocketing', 'interlining']),
    fallback: 'main',
  },
  construction: {
    allowed: new Set([
      'single_jersey',
      'pique',
      'interlock',
      'rib_1x1',
      'rib_2x2',
      'fleece',
      'french_terry',
      'waffle',
      'poplin',
      'oxford',
      'twill',
      'denim',
      'canvas',
      'other',
    ]),
    fallback: 'other',
  },
  usableWidthUnit: { allowed: new Set(['cm', 'inch']), fallback: null },
  lengthUnit: { allowed: new Set(['cm', 'inch']), fallback: null },
  unit: { allowed: new Set(['cm', 'inch']), fallback: 'cm' },
  widthType: { allowed: new Set(['open', 'tubular', 'cuttable']), fallback: null },
  shadeDepth: { allowed: new Set(['light', 'medium', 'dark']), fallback: null },
  category: {
    allowed: new Set([
      'main_label',
      'care_label',
      'size_label',
      'hangtag',
      'button',
      'zipper',
      'thread',
      'polybag',
      'carton',
      'sticker',
      'interlining',
      'elastic',
      'drawcord',
      'tape',
      'other',
    ]),
    fallback: 'other',
  },
  stitchClass: {
    allowed: new Set(['301', '401', '406', '504', '512', '514', '516', '602', '605']),
    fallback: '301',
  },
  type: { allowed: new Set(['embroidery', 'print', 'wash']), fallback: null },
  ratioType: { allowed: new Set(['solid', 'assorted']), fallback: null },
  key: {
    allowed: new Set([
      'body_length',
      'half_chest',
      'chest_circumference',
      'half_bottom',
      'shoulder_width',
      'sleeve_length',
      'sleeve_length_cb',
      'half_bicep',
      'bicep_circumference',
      'half_sleeve_opening',
      'sleeve_opening_circumference',
      'armhole_straight',
      'collar_length',
      'collar_height',
      'cuff_height',
      'placket_length',
      'placket_width',
      'side_vent',
      'neck_width',
      'front_neck_drop',
      'back_neck_drop',
      'neck_rib_height',
      'half_waist',
      'half_hip',
      'inseam',
      'outseam',
      'half_thigh',
      'half_knee',
      'half_leg_opening',
      'front_rise',
      'back_rise',
      'waistband_height',
      'other',
    ]),
    fallback: 'other',
  },
};

function normalizeEnum(key: string, val: unknown, parentKey?: string): unknown {
  // sampleRequirements[].type is a free string, NOT decoration type enum
  if (key === 'type' && parentKey === 'sampleRequirements') return val;

  const rule = ENUM_ALLOWED[key];
  if (!rule || val === null || val === undefined) return val;
  if (typeof val !== 'string') return rule.fallback;

  let cleaned = val.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (cleaned === 'in' || cleaned === 'inches' || cleaned === '"') cleaned = 'inch';
  if (cleaned === 'cms') cleaned = 'cm';
  if (cleaned === 't_shirt' || cleaned === 'tee') cleaned = 'tshirt';
  if (cleaned === 'piqué') cleaned = 'pique';
  if (cleaned === '1x1_rib') cleaned = 'rib_1x1';
  if (cleaned === '2x2_rib') cleaned = 'rib_2x2';

  if (rule.allowed.has(cleaned)) return cleaned;
  return rule.fallback;
}

/**
 * Recursively coerces Gemini raw JSON strings into numbers/enums before Zod validation.
 */
export function coerceDeep(raw: unknown, parentKey?: string): unknown {
  if (Array.isArray(raw)) {
    return raw.map((item) => coerceDeep(item, parentKey));
  }
  if (raw !== null && typeof raw === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (v === undefined) {
        out[k] = null;
        continue;
      }

      if (NUMERIC_KEYS.has(k) || k === 'sourcePage') {
        if (v === null) {
          out[k] = null;
        } else {
          const parsed = parseMeasurement(v);
          if (parsed === null) {
            out[k] = null;
          } else if (INT_KEYS.has(k)) {
            const rounded = Math.round(parsed);
            out[k] = k === 'sourcePage' && rounded < 1 ? null : rounded;
          } else {
            out[k] = parsed;
          }
        }
        continue;
      }

      if (k in ENUM_ALLOWED && typeof v === 'string') {
        out[k] = normalizeEnum(k, v, parentKey);
        continue;
      }

      out[k] = coerceDeep(v, k);
    }
    return out;
  }
  return raw;
}

function normalizeSizeLabel(s: string): string {
  const upper = s.trim().toUpperCase();
  return SIZE_ALIASES[upper] ?? upper;
}

function sortSizes(sizes: string[]): string[] {
  const unique = Array.from(new Set(sizes.map(normalizeSizeLabel).filter(Boolean)));
  const alphaIndex = new Map<string, number>(SIZE_ORDER.map((s, idx) => [s, idx]));

  return unique.sort((a, b) => {
    const ai = alphaIndex.get(a);
    const bi = alphaIndex.get(b);
    if (ai !== undefined && bi !== undefined) return ai - bi;
    if (ai !== undefined) return -1;
    if (bi !== undefined) return 1;

    const an = Number(a);
    const bn = Number(b);
    const aIsNum = Number.isFinite(an) && /^\d+(\.\d+)?$/.test(a);
    const bIsNum = Number.isFinite(bn) && /^\d+(\.\d+)?$/.test(b);
    if (aIsNum && bIsNum) return an - bn;
    if (aIsNum) return 1;
    if (bIsNum) return -1;
    return a.localeCompare(b);
  });
}

function normalizeButtonSize(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const match = /(\d{2})\s*(l|ligne|lignes)\b/i.exec(trimmed);
  if (match) return `${match[1]}L`;
  return trimmed;
}

/**
 * Converts a validated GeminiTechPack (array-form measurement values) into a
 * normalized ExtractedTechPack (record-form values, sorted sizes, cm widths/seams, derived half keys).
 */
export function normalizeTechPack(gemini: GeminiTechPack): ExtractedTechPack {
  // 1. Convert measurement points values array -> record with normalized size keys
  const rawSizes = [...gemini.measurements.sizes];
  const points: MeasurementPoint[] = gemini.measurements.points.map((pt) => {
    const rec: Record<string, number | null> = {};
    for (const entry of pt.values) {
      const sz = normalizeSizeLabel(entry.size);
      if (!sz) continue;
      rawSizes.push(sz);
      rec[sz] = entry.value;
    }
    return {
      key: pt.key,
      code: pt.code?.trim() || null,
      description: pt.description.trim(),
      tolerance: pt.tolerance,
      values: rec,
      sourcePage: pt.sourcePage,
    };
  });

  // 2. Dedupe & sort sizes
  const sizes = sortSizes(rawSizes);

  // 3. Resolve baseSize
  const normalizedBase = gemini.measurements.baseSize
    ? normalizeSizeLabel(gemini.measurements.baseSize)
    : null;
  const baseSize =
    normalizedBase && sizes.includes(normalizedBase)
      ? normalizedBase
      : sizes.length > 0
        ? sizes[Math.floor((sizes.length - 1) / 2)]
        : null;

  // 4. Derive half-keys from circumference keys only when half-key is absent
  const existingKeys = new Set(points.map((p) => p.key));
  const circumferencePairs: Array<{
    full: MeasurementPoint['key'];
    half: MeasurementPoint['key'];
  }> = [
    { full: 'chest_circumference', half: 'half_chest' },
    { full: 'bicep_circumference', half: 'half_bicep' },
    { full: 'sleeve_opening_circumference', half: 'half_sleeve_opening' },
  ];

  for (const pair of circumferencePairs) {
    if (!existingKeys.has(pair.half)) {
      const fullPt = points.find((p) => p.key === pair.full);
      if (fullPt) {
        const halfValues: Record<string, number | null> = {};
        for (const [k, v] of Object.entries(fullPt.values)) {
          halfValues[k] = v === null ? null : round(v / 2, 4);
        }
        points.push({
          key: pair.half,
          code: fullPt.code,
          description: `${fullPt.description} (derived ÷2)`,
          tolerance: fullPt.tolerance !== null ? round(fullPt.tolerance / 2, 4) : null,
          values: halfValues,
          sourcePage: fullPt.sourcePage,
        });
        existingKeys.add(pair.half);
      }
    }
  }

  // 5. Convert fabric usableWidth and seam lengths to cm
  const fabrics = gemini.fabrics.map((f) => {
    const unit = f.usableWidthUnit ?? 'cm';
    return {
      ...f,
      usableWidth:
        f.usableWidth !== null ? round(toCm(f.usableWidth, unit), 4) : null,
      usableWidthUnit: f.usableWidth !== null ? ('cm' as const) : f.usableWidthUnit,
    };
  });

  const seams = gemini.seams.map((s) => {
    const unit = s.lengthUnit ?? 'cm';
    return {
      ...s,
      name: s.name.trim(),
      length: s.length !== null ? round(toCm(s.length, unit), 4) : null,
      lengthUnit: s.length !== null ? ('cm' as const) : s.lengthUnit,
    };
  });

  // 6. Normalize breakdown sizes & colorway shadeDepth / orderQty
  const breakdown = gemini.orderQuantities.breakdown.map((row) => ({
    colorway: row.colorway.trim(),
    size: normalizeSizeLabel(row.size),
    qty: Math.max(0, Math.round(row.qty)),
  }));

  const breakdownByColor = new Map<string, number>();
  for (const row of breakdown) {
    const key = row.colorway.toLowerCase();
    breakdownByColor.set(key, (breakdownByColor.get(key) ?? 0) + row.qty);
  }

  const colorways = gemini.colorways.map((c) => {
    const name = c.name.trim();
    const summed = breakdownByColor.get(name.toLowerCase());
    const orderQty =
      c.orderQty !== null
        ? Math.round(c.orderQty)
        : summed !== undefined && summed > 0
          ? summed
          : null;
    return {
      ...c,
      name,
      code: c.code?.trim() || null,
      pantone: c.pantone?.trim() || null,
      shadeDepth: deriveShadeDepth({ name, pantone: c.pantone, shadeDepth: c.shadeDepth }),
      orderQty,
    };
  });

  // 7. Resolve orderQuantities.totalQty
  const breakdownSum = breakdown.reduce((s, r) => s + r.qty, 0);
  const colorwaySum = colorways.reduce((s, c) => s + (c.orderQty ?? 0), 0);
  const totalQty =
    gemini.orderQuantities.totalQty !== null
      ? Math.round(gemini.orderQuantities.totalQty)
      : breakdownSum > 0
        ? breakdownSum
        : colorwaySum > 0
          ? colorwaySum
          : null;

  // 8. Trim strings & normalize button ligne
  const trims = gemini.trims.map((t) => ({
    ...t,
    name: t.name.trim(),
    description: t.description?.trim() || null,
    size: t.category === 'button' ? normalizeButtonSize(t.size) : t.size?.trim() || null,
    color: t.color?.trim() || null,
    material: t.material?.trim() || null,
    placement: t.placement?.trim() || null,
  }));

  const normalized: ExtractedTechPack = {
    meta: {
      ...gemini.meta,
      buyer: gemini.meta.buyer?.trim() || null,
      brand: gemini.meta.brand?.trim() || null,
      styleNo: gemini.meta.styleNo?.trim() || null,
      styleName: gemini.meta.styleName?.trim() || null,
      season: gemini.meta.season?.trim() || null,
      description: gemini.meta.description?.trim() || null,
      techPackDate: gemini.meta.techPackDate?.trim() || null,
      techPackVersion: gemini.meta.techPackVersion?.trim() || null,
    },
    fabrics,
    colorways,
    measurements: {
      unit: gemini.measurements.unit,
      baseSize,
      sizes,
      points,
    },
    orderQuantities: {
      ...gemini.orderQuantities,
      totalQty,
      sizeRatio: gemini.orderQuantities.sizeRatio?.trim() || null,
      breakdown,
      shipmentDate: gemini.orderQuantities.shipmentDate?.trim() || null,
      destination: gemini.orderQuantities.destination?.trim() || null,
      incoterm: gemini.orderQuantities.incoterm?.trim() || null,
    },
    trims,
    seams,
    decorations: gemini.decorations.map((d) => ({
      ...d,
      description: d.description.trim(),
      placement: d.placement?.trim() || null,
      size: d.size?.trim() || null,
    })),
    packing: {
      ...gemini.packing,
      method: gemini.packing.method?.trim() || null,
      assortmentRatio: gemini.packing.assortmentRatio?.trim() || null,
      cartonDimensions: gemini.packing.cartonDimensions?.trim() || null,
      cartonMarking: gemini.packing.cartonMarking?.trim() || null,
    },
    shrinkage: {
      ...gemini.shrinkage,
      testMethod: gemini.shrinkage.testMethod?.trim() || null,
    },
    testing: {
      ...gemini.testing,
      standard: gemini.testing.standard?.trim() || null,
      requirements: gemini.testing.requirements.map((r) => r.trim()).filter(Boolean),
    },
    sampleRequirements: gemini.sampleRequirements.map((sr) => ({
      ...sr,
      type: sr.type.trim(),
      size: sr.size?.trim() || null,
      dueDate: sr.dueDate?.trim() || null,
    })),
    notes: gemini.notes.map((n) => n.trim()).filter(Boolean),
  };

  return ExtractedTechPackSchema.parse(normalized);
}
