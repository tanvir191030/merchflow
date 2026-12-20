import { z } from 'zod';
import {
  GarmentTypeSchema,
  MeasurementUnitSchema,
  ProductCategorySchema,
  ShadeDepthSchema,
} from './common';

const nStr = z.string().nullable();
const nNum = z.number().nullable();
const page = z.number().int().min(1).nullable();

export const FabricConstructionSchema = z.enum([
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
]);

export const FabricRoleSchema = z.enum([
  'main',
  'rib',
  'contrast',
  'lining',
  'pocketing',
  'interlining',
]);

export const FabricWidthTypeSchema = z.enum(['open', 'tubular', 'cuttable']);

export const FabricSchema = z.object({
  role: FabricRoleSchema,
  description: nStr,
  construction: FabricConstructionSchema.nullable(),
  composition: nStr,
  yarnCount: nStr,
  gsm: nNum,
  usableWidth: nNum,
  usableWidthUnit: MeasurementUnitSchema.nullable(),
  widthType: FabricWidthTypeSchema.nullable(),
  finish: nStr,
  sourcePage: page,
});

export const ColorwaySchema = z.object({
  name: z.string(),
  code: nStr,
  pantone: nStr,
  shadeDepth: ShadeDepthSchema.nullable(),
  orderQty: nNum,
});

export const PomKeySchema = z.enum([
  // tops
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
  // bottoms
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
]);

export const MeasurementPointSchema = z.object({
  key: PomKeySchema,
  code: nStr,
  description: z.string(),
  tolerance: nNum,
  values: z.record(z.string(), z.number().nullable()),
  sourcePage: page,
});

export const MeasurementChartSchema = z.object({
  unit: MeasurementUnitSchema,
  baseSize: nStr,
  sizes: z.array(z.string()),
  points: z.array(MeasurementPointSchema),
});

/**
 * Gemini-facing measurement value entry (array form instead of dynamic z.record)
 * because Gemini structured JSON schema rejects arbitrary additionalProperties maps.
 */
export const GeminiMeasurementValueSchema = z.object({
  size: z.string(),
  value: z.number().nullable(),
});

export const GeminiMeasurementPointSchema = z.object({
  key: PomKeySchema,
  code: nStr,
  description: z.string(),
  tolerance: nNum,
  values: z.array(GeminiMeasurementValueSchema),
  sourcePage: page,
});

export const GeminiMeasurementChartSchema = z.object({
  unit: MeasurementUnitSchema,
  baseSize: nStr,
  sizes: z.array(z.string()),
  points: z.array(GeminiMeasurementPointSchema),
});

export const QtyBreakdownRowSchema = z.object({
  colorway: z.string(),
  size: z.string(),
  qty: z.number().int().nonnegative(),
});

export const OrderQuantitiesSchema = z.object({
  totalQty: nNum,
  sizeRatio: nStr,
  breakdown: z.array(QtyBreakdownRowSchema),
  shipmentDate: nStr,
  destination: nStr,
  incoterm: nStr,
});

export const TrimCategorySchema = z.enum([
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
]);

export const TrimSchema = z.object({
  category: TrimCategorySchema,
  name: z.string(),
  description: nStr,
  size: nStr,
  color: nStr,
  material: nStr,
  placement: nStr,
  quantityPerGarment: nNum,
  sourcePage: page,
});

export const StitchClassSchema = z.enum([
  '301',
  '401',
  '406',
  '504',
  '512',
  '514',
  '516',
  '602',
  '605',
]);

export const SeamSchema = z.object({
  name: z.string(),
  stitchClass: StitchClassSchema,
  length: nNum,
  lengthUnit: MeasurementUnitSchema.nullable(),
  sourcePage: page,
});

export const DecorationTypeSchema = z.enum(['embroidery', 'print', 'wash']);

export const DecorationSchema = z.object({
  type: DecorationTypeSchema,
  description: z.string(),
  placement: nStr,
  size: nStr,
  stitchCount: nNum,
  colors: nNum,
  sourcePage: page,
});

export const PackingRatioTypeSchema = z.enum(['solid', 'assorted']);

export const PackingSchema = z.object({
  method: nStr,
  pcsPerPolybag: nNum,
  pcsPerCarton: nNum,
  ratioType: PackingRatioTypeSchema.nullable(),
  assortmentRatio: nStr,
  cartonDimensions: nStr,
  cartonMarking: nStr,
  sourcePage: page,
});

export const ShrinkageSchema = z.object({
  lengthPct: nNum,
  widthPct: nNum,
  testMethod: nStr,
  sourcePage: page,
});

export const TestingSchema = z.object({
  standard: nStr,
  requirements: z.array(z.string()),
  sourcePage: page,
});

export const SampleRequirementSchema = z.object({
  type: z.string(),
  qty: nNum,
  size: nStr,
  dueDate: nStr,
});

export const GenderSchema = z.enum(['men', 'women', 'unisex', 'boys', 'girls']);

export const TechPackMetaSchema = z.object({
  buyer: nStr,
  brand: nStr,
  styleNo: nStr,
  styleName: nStr,
  season: nStr,
  garmentType: GarmentTypeSchema,
  productCategory: ProductCategorySchema,
  gender: GenderSchema.nullable(),
  description: nStr,
  techPackDate: nStr,
  techPackVersion: nStr,
  pageCount: nNum,
});

export const ExtractedTechPackSchema = z.object({
  meta: TechPackMetaSchema,
  fabrics: z.array(FabricSchema),
  colorways: z.array(ColorwaySchema),
  measurements: MeasurementChartSchema,
  orderQuantities: OrderQuantitiesSchema,
  trims: z.array(TrimSchema),
  seams: z.array(SeamSchema),
  decorations: z.array(DecorationSchema),
  packing: PackingSchema,
  shrinkage: ShrinkageSchema,
  testing: TestingSchema,
  sampleRequirements: z.array(SampleRequirementSchema),
  notes: z.array(z.string()),
});

/**
 * Gemini-facing variant of ExtractedTechPackSchema.
 * Identical except measurements.points[].values uses array-of-{size, value}.
 */
export const GeminiTechPackSchema = z.object({
  meta: TechPackMetaSchema,
  fabrics: z.array(FabricSchema),
  colorways: z.array(ColorwaySchema),
  measurements: GeminiMeasurementChartSchema,
  orderQuantities: OrderQuantitiesSchema,
  trims: z.array(TrimSchema),
  seams: z.array(SeamSchema),
  decorations: z.array(DecorationSchema),
  packing: PackingSchema,
  shrinkage: ShrinkageSchema,
  testing: TestingSchema,
  sampleRequirements: z.array(SampleRequirementSchema),
  notes: z.array(z.string()),
});

export type FabricConstruction = z.infer<typeof FabricConstructionSchema>;
export type FabricRole = z.infer<typeof FabricRoleSchema>;
export type Fabric = z.infer<typeof FabricSchema>;
export type Colorway = z.infer<typeof ColorwaySchema>;
export type PomKey = z.infer<typeof PomKeySchema>;
export type MeasurementPoint = z.infer<typeof MeasurementPointSchema>;
export type MeasurementChart = z.infer<typeof MeasurementChartSchema>;
export type GeminiMeasurementPoint = z.infer<typeof GeminiMeasurementPointSchema>;
export type QtyBreakdownRow = z.infer<typeof QtyBreakdownRowSchema>;
export type OrderQuantities = z.infer<typeof OrderQuantitiesSchema>;
export type TrimCategory = z.infer<typeof TrimCategorySchema>;
export type Trim = z.infer<typeof TrimSchema>;
export type StitchClass = z.infer<typeof StitchClassSchema>;
export type Seam = z.infer<typeof SeamSchema>;
export type Decoration = z.infer<typeof DecorationSchema>;
export type Packing = z.infer<typeof PackingSchema>;
export type Shrinkage = z.infer<typeof ShrinkageSchema>;
export type Testing = z.infer<typeof TestingSchema>;
export type SampleRequirement = z.infer<typeof SampleRequirementSchema>;
export type TechPackMeta = z.infer<typeof TechPackMetaSchema>;
export type ExtractedTechPack = z.infer<typeof ExtractedTechPackSchema>;
export type GeminiTechPack = z.infer<typeof GeminiTechPackSchema>;
