import { z } from 'zod';

export const GarmentTypeSchema = z.enum(['knit', 'woven']);

export const ProductCategorySchema = z.enum([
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
]);

export const SeveritySchema = z.enum(['critical', 'warning']);

export const DepartmentSchema = z.enum([
  'knitting_dyeing',
  'store_trims',
  'cad_cutting',
  'sample_ie',
  'wash_print_emb',
  'buyer_clarification',
]);

export const ChannelSchema = z.enum(['email', 'whatsapp']);

export const DispatchModeSchema = z.enum(['simulation', 'live']);

export const ShadeDepthSchema = z.enum(['light', 'medium', 'dark']);

export const MeasurementUnitSchema = z.enum(['cm', 'inch']);

export const StyleStatusSchema = z.enum([
  'draft',
  'extracted',
  'reviewed',
  'dispatched',
  'partially_dispatched',
  'archived',
]);

export type GarmentType = z.infer<typeof GarmentTypeSchema>;
export type ProductCategory = z.infer<typeof ProductCategorySchema>;
export type Severity = z.infer<typeof SeveritySchema>;
export type Department = z.infer<typeof DepartmentSchema>;
export type Channel = z.infer<typeof ChannelSchema>;
export type DispatchMode = z.infer<typeof DispatchModeSchema>;
export type ShadeDepth = z.infer<typeof ShadeDepthSchema>;
export type MeasurementUnit = z.infer<typeof MeasurementUnitSchema>;
export type StyleStatus = z.infer<typeof StyleStatusSchema>;
