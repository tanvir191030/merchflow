import { z } from 'zod';
import { DepartmentSchema, SeveritySchema } from './common';

export const OverrideInputTypeSchema = z.enum([
  'percent_pair',
  'number',
  'text',
  'ligne',
  'ratio',
  'pantone_list',
  'size_breakdown',
]);

export const ChecklistItemSchema = z.object({
  id: z.string(),
  fieldKey: z.string(),
  label: z.string(),
  garmentType: z.enum(['knit', 'woven', 'both']),
  severity: SeveritySchema,
  jsonPaths: z.array(z.string()),
  appliesWhen: z.object({ exists: z.string() }).nullable(),
  inputType: OverrideInputTypeSchema,
  defaultValue: z.unknown().nullable(),
  unit: z.string().nullable(),
  department: DepartmentSchema,
  impactsCosting: z.boolean(),
  buyerQuestion: z.string(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
});

export const MissingFieldStatusSchema = z.enum(['open', 'overridden']);

export const MissingFieldSchema = z.object({
  fieldKey: z.string(),
  label: z.string(),
  severity: SeveritySchema,
  department: DepartmentSchema,
  jsonPaths: z.array(z.string()),
  inputType: OverrideInputTypeSchema,
  unit: z.string().nullable(),
  reason: z.string(),
  impactsCosting: z.boolean(),
  fallbackValue: z.unknown().nullable(),
  fallbackLabel: z.string(),
  status: MissingFieldStatusSchema,
  overrideValue: z.unknown().nullable(),
  overriddenAt: z.string().nullable(),
  buyerQuestion: z.string(),
  includeInBuyerEmail: z.boolean(),
});

export const OverrideEntrySchema = z.object({
  value: z.unknown(),
  note: z.string().nullable(),
  at: z.string(),
});

export const OverridesSchema = z.record(z.string(), OverrideEntrySchema);

export const OverrideValueSchemas = {
  percent_pair: z.object({
    lengthPct: z.number().min(0).max(15),
    widthPct: z.number().min(0).max(15),
  }),
  number: z.number().finite().nonnegative(),
  text: z.string().trim().min(1).max(500),
  ligne: z.string().regex(/^\d{2}L$/, 'Format: 18L'),
  ratio: z
    .object({
      pcsPerCarton: z.number().int().min(1).max(500),
      ratioType: z.enum(['solid', 'assorted']),
      assortmentRatio: z.string().regex(/^\d+(:\d+)*$/).nullable(),
    })
    .refine(
      (v) =>
        v.ratioType === 'solid' ||
        (v.assortmentRatio !== null &&
          v.assortmentRatio
            .split(':')
            .reduce((s, n) => s + Number(n), 0) === v.pcsPerCarton),
      { message: 'Assortment ratio must sum to pcs per carton' },
    ),
  pantone_list: z
    .array(
      z.object({
        colorway: z.string(),
        pantone: z.string().regex(/^\d{2}-\d{4}\s?(TCX|TPX|TPG|C)?$/i),
      }),
    )
    .min(1),
  size_breakdown: z
    .array(
      z.object({
        colorway: z.string(),
        size: z.string(),
        qty: z.number().int().min(0),
      }),
    )
    .min(1),
} as const;

export type OverrideInputType = z.infer<typeof OverrideInputTypeSchema>;
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;
export type MissingFieldStatus = z.infer<typeof MissingFieldStatusSchema>;
export type MissingField = z.infer<typeof MissingFieldSchema>;
export type OverrideEntry = z.infer<typeof OverrideEntrySchema>;
export type Overrides = z.infer<typeof OverridesSchema>;

export type PercentPairOverride = z.infer<typeof OverrideValueSchemas.percent_pair>;
export type RatioOverride = z.infer<typeof OverrideValueSchemas.ratio>;
export type PantoneListOverride = z.infer<typeof OverrideValueSchemas.pantone_list>;
export type SizeBreakdownOverride = z.infer<typeof OverrideValueSchemas.size_breakdown>;
