import type { Department, ProductCategory, ShadeDepth } from '@/types/common';
import type { FabricConstruction, StitchClass, TrimCategory } from '@/types/techpack';

/** Metres of thread per metre of seam (Coats industry approximations). */
export const THREAD_RATIOS: Record<StitchClass, number> = {
  '301': 2.5, // lockstitch
  '401': 5.5, // chainstitch
  '406': 18, // 2-needle bottom coverstitch
  '504': 14, // 3-thread overlock
  '512': 16, // 4-thread mock safety
  '514': 18, // 4-thread overlock
  '516': 20, // 5-thread safety stitch
  '602': 25, // 2-needle top & bottom cover
  '605': 28, // 3-needle top & bottom cover
};

/** Finished GSM fallback by construction when GSM is missing (also flagged critical by the radar). */
export const GSM_FALLBACKS: Record<FabricConstruction, number> = {
  single_jersey: 160,
  pique: 220,
  interlock: 220,
  rib_1x1: 220,
  rib_2x2: 240,
  fleece: 280,
  french_terry: 260,
  waffle: 200,
  poplin: 110,
  oxford: 140,
  twill: 230,
  denim: 340,
  canvas: 300,
  other: 180,
};

export const GSM_SANE_RANGE = { min: 80, max: 600 } as const;

export const SIZE_ORDER = [
  'XXS',
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  '3XL',
  '4XL',
  '5XL',
] as const;

export const SIZE_ALIASES: Record<string, string> = {
  '2XL': 'XXL',
  XXXL: '3XL',
  '2XS': 'XXS',
  SMALL: 'S',
  MEDIUM: 'M',
  LARGE: 'L',
};

export const DEFAULT_PARAMS = {
  cuttingWastagePctKnit: 8,
  processLossPctKnit: 10,
  wastagePctWoven: 3,
  markerEfficiencyPctWoven: 82,
  trimsWastagePct: 3,
  threadWastagePct: 15,
  commercialPct: 5,
  marginPct: 8,
  knitAllowancesCm: {
    bodyLength: 4,
    chestWidth: 2,
    sleeveLength: 3,
    bicepWidth: 2,
  },
  wovenAllowancesIn: {
    bodyLength: 2,
    chestWidth: 1.5,
    sleeveLength: 2,
    bicepWidth: 1,
  },
  defaultUsableWidthIn: 57,
  defaultEmbroideryStitches: 5000,
} as const;

/** Category-specific trim wastage overrides; everything else uses params.trimsWastagePct. */
export const TRIM_WASTAGE_BY_CATEGORY: Partial<Record<TrimCategory, number>> = {
  button: 5,
  polybag: 2,
  zipper: 2,
};

export const CARTON_WASTAGE_PCT = 1;
export const CUT_ALLOWANCE_PCT = 3; // extra cut qty shown to CAD & Cutting only; NOT used in costing
export const THREAD_CONE_LENGTH_M: Record<string, number> = {
  thread_spun_poly_40_2_4000m: 4000,
};
export const DEFAULT_CONE_LENGTH_M = 4000;

export const PIECES_PER_UNIT: Record<'pc' | 'dz' | 'gross' | 'carton', number> = {
  pc: 1,
  dz: 12,
  gross: 144,
  carton: 1,
};

export const DEPARTMENTS: Array<{
  key: Department;
  title: string;
  icon: string;
  short: string;
}> = [
  { key: 'knitting_dyeing', title: 'Knitting & Dyeing', icon: 'Layers', short: 'K&D' },
  { key: 'store_trims', title: 'Store & Trims', icon: 'PackageOpen', short: 'Store' },
  { key: 'cad_cutting', title: 'CAD & Cutting', icon: 'Scissors', short: 'CAD' },
  { key: 'sample_ie', title: 'Sample & IE (Sewing)', icon: 'Shirt', short: 'Sample' },
  { key: 'wash_print_emb', title: 'Washing / Print / Embroidery', icon: 'Droplets', short: 'WPE' },
  { key: 'buyer_clarification', title: 'Buyer Clarification', icon: 'MessageSquareWarning', short: 'Buyer' },
];

export const DEFAULT_SEAMS: Record<
  ProductCategory,
  Array<{ name: string; stitchClass: StitchClass; lengthCm: number }>
> = {
  polo: [
    { name: 'Shoulder join', stitchClass: '514', lengthCm: 30 },
    { name: 'Sleeve attach', stitchClass: '514', lengthCm: 100 },
    { name: 'Side seam & underarm', stitchClass: '514', lengthCm: 120 },
    { name: 'Cuff attach', stitchClass: '514', lengthCm: 80 },
    { name: 'Collar attach', stitchClass: '301', lengthCm: 46 },
    { name: 'Placket attach & box', stitchClass: '301', lengthCm: 40 },
    { name: 'Side vent', stitchClass: '301', lengthCm: 16 },
    { name: 'Back neck tape', stitchClass: '301', lengthCm: 20 },
    { name: 'Label attach', stitchClass: '301', lengthCm: 10 },
    { name: 'Bottom hem', stitchClass: '406', lengthCm: 112 },
  ],
  tshirt: [
    { name: 'Shoulder join', stitchClass: '514', lengthCm: 30 },
    { name: 'Neck rib attach', stitchClass: '514', lengthCm: 50 },
    { name: 'Sleeve attach', stitchClass: '514', lengthCm: 100 },
    { name: 'Side seam', stitchClass: '514', lengthCm: 120 },
    { name: 'Neck topstitch', stitchClass: '406', lengthCm: 50 },
    { name: 'Sleeve hem', stitchClass: '406', lengthCm: 76 },
    { name: 'Bottom hem', stitchClass: '406', lengthCm: 112 },
    { name: 'Back neck tape', stitchClass: '301', lengthCm: 20 },
    { name: 'Label attach', stitchClass: '301', lengthCm: 10 },
  ],
  sweatshirt: [
    { name: 'Shoulder join', stitchClass: '514', lengthCm: 30 },
    { name: 'Neck rib attach', stitchClass: '514', lengthCm: 50 },
    { name: 'Sleeve attach', stitchClass: '514', lengthCm: 100 },
    { name: 'Side seam', stitchClass: '514', lengthCm: 120 },
    { name: 'Neck topstitch', stitchClass: '406', lengthCm: 50 },
    { name: 'Sleeve hem', stitchClass: '406', lengthCm: 76 },
    { name: 'Bottom hem', stitchClass: '406', lengthCm: 112 },
    { name: 'Back neck tape', stitchClass: '301', lengthCm: 20 },
    { name: 'Label attach', stitchClass: '301', lengthCm: 10 },
    { name: 'Cuff attach', stitchClass: '514', lengthCm: 50 },
    { name: 'Waistband attach', stitchClass: '514', lengthCm: 110 },
  ],
  hoodie: [
    { name: 'Shoulder join', stitchClass: '514', lengthCm: 30 },
    { name: 'Neck rib attach', stitchClass: '514', lengthCm: 50 },
    { name: 'Sleeve attach', stitchClass: '514', lengthCm: 100 },
    { name: 'Side seam', stitchClass: '514', lengthCm: 120 },
    { name: 'Neck topstitch', stitchClass: '406', lengthCm: 50 },
    { name: 'Sleeve hem', stitchClass: '406', lengthCm: 76 },
    { name: 'Bottom hem', stitchClass: '406', lengthCm: 112 },
    { name: 'Back neck tape', stitchClass: '301', lengthCm: 20 },
    { name: 'Label attach', stitchClass: '301', lengthCm: 10 },
    { name: 'Cuff attach', stitchClass: '514', lengthCm: 50 },
    { name: 'Waistband attach', stitchClass: '514', lengthCm: 110 },
    { name: 'Hood join & attach', stitchClass: '514', lengthCm: 120 },
    { name: 'Pocket attach', stitchClass: '301', lengthCm: 90 },
  ],
  shirt: [
    { name: 'Shoulder/yoke', stitchClass: '301', lengthCm: 60 },
    { name: 'Sleeve attach', stitchClass: '516', lengthCm: 110 },
    { name: 'Side & underarm', stitchClass: '516', lengthCm: 220 },
    { name: 'Collar make & attach', stitchClass: '301', lengthCm: 120 },
    { name: 'Cuff make & attach', stitchClass: '301', lengthCm: 100 },
    { name: 'Front placket', stitchClass: '301', lengthCm: 150 },
    { name: 'Bottom hem', stitchClass: '301', lengthCm: 120 },
    { name: 'Pocket', stitchClass: '301', lengthCm: 40 },
  ],
  trouser: [
    { name: 'Inseam', stitchClass: '516', lengthCm: 160 },
    { name: 'Outseam', stitchClass: '516', lengthCm: 210 },
    { name: 'Seat & crotch', stitchClass: '516', lengthCm: 70 },
    { name: 'Waistband', stitchClass: '301', lengthCm: 200 },
    { name: 'Fly', stitchClass: '301', lengthCm: 40 },
    { name: 'Pockets', stitchClass: '301', lengthCm: 160 },
    { name: 'Bottom hem', stitchClass: '301', lengthCm: 90 },
    { name: 'Belt loops', stitchClass: '401', lengthCm: 50 },
  ],
  shorts: [
    { name: 'Inseam', stitchClass: '516', lengthCm: 50 },
    { name: 'Outseam', stitchClass: '516', lengthCm: 100 },
    { name: 'Seat & crotch', stitchClass: '516', lengthCm: 70 },
    { name: 'Waistband', stitchClass: '301', lengthCm: 200 },
    { name: 'Fly', stitchClass: '301', lengthCm: 40 },
    { name: 'Pockets', stitchClass: '301', lengthCm: 160 },
    { name: 'Bottom hem', stitchClass: '301', lengthCm: 120 },
    { name: 'Belt loops', stitchClass: '401', lengthCm: 50 },
  ],
  jacket: [
    { name: 'Shoulder/yoke', stitchClass: '301', lengthCm: 60 },
    { name: 'Sleeve attach', stitchClass: '516', lengthCm: 110 },
    { name: 'Side & underarm', stitchClass: '516', lengthCm: 220 },
    { name: 'Collar make & attach', stitchClass: '301', lengthCm: 120 },
    { name: 'Cuff make & attach', stitchClass: '301', lengthCm: 100 },
    { name: 'Front placket', stitchClass: '301', lengthCm: 150 },
    { name: 'Bottom hem', stitchClass: '301', lengthCm: 120 },
    { name: 'Pocket', stitchClass: '301', lengthCm: 40 },
  ],
  dress: [
    { name: 'Shoulder/yoke', stitchClass: '301', lengthCm: 60 },
    { name: 'Sleeve attach', stitchClass: '516', lengthCm: 110 },
    { name: 'Side & underarm', stitchClass: '516', lengthCm: 220 },
    { name: 'Collar make & attach', stitchClass: '301', lengthCm: 120 },
    { name: 'Bottom hem', stitchClass: '301', lengthCm: 140 },
  ],
  other: [],
};

/** Derives shade depth from explicit shadeDepth, Pantone TCX/TPX lightness prefix, or colorway name. */
export function deriveShadeDepth(colorway: {
  name: string;
  pantone: string | null;
  shadeDepth: ShadeDepth | null;
}): ShadeDepth {
  if (colorway.shadeDepth) return colorway.shadeDepth;

  if (colorway.pantone) {
    const m = /^(\d{2})-\d{4}/.exec(colorway.pantone.trim());
    if (m) {
      const lightness = Number(m[1]);
      if (lightness >= 11 && lightness <= 13) return 'light';
      if (lightness >= 14 && lightness <= 16) return 'medium';
      if (lightness >= 17 && lightness <= 19) return 'dark';
    }
  }

  const lower = colorway.name.toLowerCase();
  if (/(white|ecru|cream|ivory|natural|optic)/.test(lower)) return 'light';
  if (/(black|navy|charcoal|bottle|maroon|burgundy|forest|anthracite)/.test(lower)) {
    return 'dark';
  }
  return 'medium';
}
