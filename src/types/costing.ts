import { z } from 'zod';
import { GarmentTypeSchema, ShadeDepthSchema } from './common';
import { StitchClassSchema } from './techpack';

/* ---------- Rate snapshot ---------- */

export const RateUnitSchema = z.enum([
  'kg',
  'yd',
  'm',
  'pc',
  'gross',
  'dz',
  'cone',
  'carton',
  '1000_stitches',
  'percent',
]);

export const RateSnapshotEntrySchema = z.object({
  rateKey: z.string(),
  itemName: z.string(),
  category: z.string(),
  unit: RateUnitSchema,
  unitPrice: z.number().nonnegative(),
});

export const RateSnapshotSchema = z.object({
  takenAt: z.string(),
  entries: z.record(z.string(), RateSnapshotEntrySchema),
});

/* ---------- User-editable params ---------- */

export const KnitAllowancesCmSchema = z.object({
  bodyLength: z.number().min(0).max(20),
  chestWidth: z.number().min(0).max(20),
  sleeveLength: z.number().min(0).max(20),
  bicepWidth: z.number().min(0).max(20),
});

export const WovenAllowancesInSchema = z.object({
  bodyLength: z.number().min(0).max(8),
  chestWidth: z.number().min(0).max(8),
  sleeveLength: z.number().min(0).max(8),
  bicepWidth: z.number().min(0).max(8),
});

export const TrimLineParamSchema = z.object({
  lineId: z.string(),
  rateKey: z.string().nullable(),
  rateKeyLocked: z.boolean(),
  consumptionPerPc: z.number().min(0),
  wastagePct: z.number().min(0).max(20),
  included: z.boolean(),
});

export const CostingParamsSchema = z.object({
  rateSnapshot: RateSnapshotSchema,
  baseSize: z.string().nullable(),
  knit: z.object({
    allowancesCm: KnitAllowancesCmSchema,
    cuttingWastagePct: z.number().min(0).max(30),
    processLossPct: z.number().min(0).max(40),
    mainGsmOverride: z.number().min(80).max(600).nullable(),
    ribGsmOverride: z.number().min(80).max(600).nullable(),
    mainYarnRateKey: z.string(),
    mainKnittingRateKey: z.string(),
    ribYarnRateKey: z.string().nullable(),
    ribKnittingRateKey: z.string().nullable(),
  }),
  woven: z.object({
    mode: z.enum(['estimate', 'marker']),
    allowancesIn: WovenAllowancesInSchema,
    usableWidthInOverride: z.number().min(20).max(120).nullable(),
    markerEfficiencyPct: z.number().min(50).max(95),
    markerLengthIn: z.number().positive().nullable(),
    garmentsPerMarker: z.number().int().positive().nullable(),
    wastagePct: z.number().min(0).max(30),
    fabricRateKey: z.string(),
  }),
  trimsWastagePct: z.number().min(0).max(20),
  threadWastagePct: z.number().min(0).max(40),
  trimLines: z.array(TrimLineParamSchema),
  cmRateKey: z.string(),
  cmPerDzOverride: z.number().min(0).nullable(),
  commercialPct: z.number().min(0).max(20),
  marginPct: z.number().min(0).max(50),
});

/* ---------- Resolved input (numbers only) ---------- */

export const KnitComponentSchema = z.object({
  name: z.string(),
  fabric: z.enum(['main', 'rib']),
  lengthCm: z.number().nonnegative(),
  widthCm: z.number().nonnegative(),
  pieces: z.number().int().positive(),
  derivation: z.string(),
});

export const KnitFabricInputSchema = z.object({
  gsm: z.number().positive(),
  gsmIsFallback: z.boolean(),
  yarnRatePerKg: z.number().nonnegative(),
  knittingRatePerKg: z.number().nonnegative(),
});

export const WovenPieceSchema = z.object({
  name: z.string(),
  lengthIn: z.number().nonnegative(),
  widthIn: z.number().nonnegative(),
  pieces: z.number().int().positive(),
  derivation: z.string(),
});

export const ColorQtySchema = z.object({
  colorway: z.string(),
  qty: z.number().int().nonnegative(),
  shadeDepth: ShadeDepthSchema,
  dyeingRatePerKg: z.number().nonnegative(),
});

export const TrimCostLineSchema = z.object({
  lineId: z.string(),
  name: z.string(),
  category: z.string(),
  rateKey: z.string().nullable(),
  consumptionPerPc: z.number().nonnegative(),
  purchaseUnit: RateUnitSchema,
  unitPrice: z.number().nonnegative(),
  piecesPerPurchaseUnit: z.number().positive(),
  wastagePct: z.number().min(0),
  splitBy: z.enum(['none', 'color', 'size', 'color_size']),
});

export const SeamInputSchema = z.object({
  name: z.string(),
  stitchClass: StitchClassSchema,
  lengthCm: z.number().nonnegative(),
});

export const CostingInputSchema = z.object({
  garmentType: GarmentTypeSchema,
  orderQty: z.number().int().nonnegative(),
  colors: z.array(ColorQtySchema),
  sizeBreakdown: z.array(
    z.object({
      colorway: z.string(),
      size: z.string(),
      qty: z.number().int().nonnegative(),
    }),
  ),
  shrinkage: z.object({
    lengthPct: z.number().min(0),
    widthPct: z.number().min(0),
    isFallback: z.boolean(),
  }),
  baseSize: z.string(),
  provisional: z.boolean(),
  knit: z
    .object({
      components: z.array(KnitComponentSchema),
      main: KnitFabricInputSchema,
      rib: KnitFabricInputSchema.nullable(),
      cuttingWastagePct: z.number(),
      processLossPct: z.number(),
    })
    .nullable(),
  woven: z
    .object({
      mode: z.enum(['estimate', 'marker']),
      pieces: z.array(WovenPieceSchema),
      usableWidthIn: z.number(),
      markerEfficiencyPct: z.number(),
      markerLengthIn: z.number().nullable(),
      garmentsPerMarker: z.number().nullable(),
      wastagePct: z.number(),
      fabricRatePerYd: z.number().nonnegative(),
    })
    .nullable(),
  thread: z.object({
    seams: z.array(SeamInputSchema),
    wastagePct: z.number(),
    coneLengthM: z.number().positive(),
    conePrice: z.number().nonnegative(),
    rateKey: z.string().nullable(),
  }),
  trims: z.array(TrimCostLineSchema),
  packing: z.object({
    pcsPerCarton: z.number().int().positive(),
    isFallback: z.boolean(),
    ratioType: z.enum(['solid', 'assorted']),
    cartonPrice: z.number().nonnegative(),
    cartonWastagePct: z.number(),
  }),
  decorations: z.array(
    z.object({
      name: z.string(),
      type: z.enum(['embroidery', 'print', 'wash']),
      costPerPc: z.number().nonnegative(),
      basis: z.string(),
    }),
  ),
  cmPerDz: z.number().nonnegative(),
  commercialPct: z.number(),
  marginPct: z.number(),
  warnings: z.array(z.string()),
  blockers: z.array(z.string()),
});

/* ---------- Result ---------- */

export const FormulaTraceSchema = z.object({
  id: z.string(),
  group: z.enum(['fabric', 'thread', 'trims', 'fob']),
  label: z.string(),
  expression: z.string(),
  substituted: z.string(),
  result: z.number(),
  unit: z.string(),
});

export const FabricConsumptionSchema = z.object({
  role: z.enum(['main', 'rib']),
  netAreaCm2: z.number(),
  gsm: z.number(),
  netKgPerDz: z.number(),
  finishedKgPerDz: z.number(),
  greyKgPerDz: z.number(),
  ratePerKg: z.number(),
  costPerDz: z.number(),
});

export const BulkFabricBookingSchema = z.object({
  colorway: z.string(),
  role: z.enum(['main', 'rib', 'woven']),
  unit: z.enum(['kg', 'yd']),
  dozens: z.number(),
  finishedQty: z.number(),
  greyQty: z.number().nullable(),
  bookingQty: z.number().int(),
});

export const TrimBomLineResultSchema = z.object({
  lineId: z.string(),
  name: z.string(),
  category: z.string(),
  consumptionPerPc: z.number(),
  wastagePct: z.number(),
  unitCostPerPc: z.number(),
  costPerPc: z.number(),
  bulk: z.array(
    z.object({
      colorway: z.string().nullable(),
      size: z.string().nullable(),
      qty: z.number().int(),
    }),
  ),
  totalQty: z.number().int(),
  purchaseUnit: z.string(),
  purchaseQty: z.number().int(),
});

export const CostingResultSchema = z.object({
  blocked: z.boolean(),
  blockers: z.array(z.string()),
  isProvisional: z.boolean(),
  knit: z
    .object({
      shrinkFactor: z.number(),
      fabrics: z.array(FabricConsumptionSchema),
      totalNetKgPerDz: z.number(),
      totalFinishedKgPerDz: z.number(),
      totalGreyKgPerDz: z.number(),
      weightedDyeingRatePerKg: z.number(),
    })
    .nullable(),
  woven: z
    .object({
      mode: z.enum(['estimate', 'marker']),
      totalPieceAreaIn2: z.number().nullable(),
      ydsPerDzNet: z.number(),
      ydsPerDzGross: z.number(),
      ydsPerPc: z.number(),
      fabricCostPerDz: z.number(),
    })
    .nullable(),
  bulkFabric: z.array(BulkFabricBookingSchema),
  thread: z.object({
    netMetersPerPc: z.number(),
    grossMetersPerPc: z.number(),
    costPerPc: z.number(),
    conesByColor: z.array(
      z.object({
        colorway: z.string(),
        cones: z.number().int(),
      }),
    ),
    totalCones: z.number().int(),
  }),
  trimsBom: z.array(TrimBomLineResultSchema),
  cartons: z.object({
    byColor: z.array(
      z.object({
        colorway: z.string(),
        cartons: z.number().int(),
      }),
    ),
    total: z.number().int(),
    costPerPc: z.number(),
  }),
  cost: z.object({
    fabricPerDz: z.number(),
    trimsPerDz: z.number(),
    decorationPerDz: z.number(),
    cmPerDz: z.number(),
    subtotalPerDz: z.number(),
    commercialPerDz: z.number(),
    totalCostPerDz: z.number(),
    marginPerDz: z.number(),
    fobPerDz: z.number(),
    fobPerPc: z.number(),
    totalOrderValue: z.number(),
  }),
  breakdownPct: z.object({
    fabric: z.number(),
    trims: z.number(),
    decoration: z.number(),
    cm: z.number(),
    commercial: z.number(),
    margin: z.number(),
  }),
  trace: z.array(FormulaTraceSchema),
  warnings: z.array(z.string()),
  computedAt: z.string(),
});

export type RateUnit = z.infer<typeof RateUnitSchema>;
export type RateSnapshotEntry = z.infer<typeof RateSnapshotEntrySchema>;
export type RateSnapshot = z.infer<typeof RateSnapshotSchema>;
export type TrimLineParam = z.infer<typeof TrimLineParamSchema>;
export type CostingParams = z.infer<typeof CostingParamsSchema>;
export type KnitComponent = z.infer<typeof KnitComponentSchema>;
export type KnitFabricInput = z.infer<typeof KnitFabricInputSchema>;
export type WovenPiece = z.infer<typeof WovenPieceSchema>;
export type ColorQty = z.infer<typeof ColorQtySchema>;
export type TrimCostLine = z.infer<typeof TrimCostLineSchema>;
export type SeamInput = z.infer<typeof SeamInputSchema>;
export type CostingInput = z.infer<typeof CostingInputSchema>;
export type FormulaTrace = z.infer<typeof FormulaTraceSchema>;
export type FabricConsumption = z.infer<typeof FabricConsumptionSchema>;
export type BulkFabricBooking = z.infer<typeof BulkFabricBookingSchema>;
export type TrimBomLineResult = z.infer<typeof TrimBomLineResultSchema>;
export type CostingResult = z.infer<typeof CostingResultSchema>;
