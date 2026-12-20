import { z } from 'zod';
import {
  DepartmentSchema,
  DispatchModeSchema,
  GarmentTypeSchema,
  ProductCategorySchema,
  StyleStatusSchema,
} from './common';
import {
  CostingParamsSchema,
  CostingResultSchema,
  RateUnitSchema,
} from './costing';
import { DepartmentPayloadSchema } from './department';
import { MissingFieldSchema, OverridesSchema } from './gaps';
import { ExtractedTechPackSchema } from './techpack';

export const StyleSourceSchema = z.enum(['upload', 'demo']);

export const BuyerEmailDraftSchema = z.object({
  subject: z.string(),
  bodyText: z.string(),
  edited: z.boolean(),
});

export const AuditEventTypeSchema = z.enum([
  'style_created',
  'extraction_completed',
  'extraction_fallback',
  'override_applied',
  'override_cleared',
  'params_updated',
  'rates_refreshed',
  'costing_exported',
  'buyer_email_drafted',
  'dispatch_attempt',
  'style_status_changed',
]);

export const RateCategorySchema = z.enum([
  'Yarn',
  'Knitting',
  'Dyeing',
  'Fabric',
  'Rib',
  'Buttons',
  'Zippers',
  'Labels',
  'Thread',
  'Poly',
  'Carton',
  'Packing',
  'Embroidery',
  'Print',
  'Washing',
  'CM',
  'Parameter',
]);

export const StyleRecordSchema = z.object({
  id: z.string(),
  styleNo: z.string(),
  buyer: z.string().nullable(),
  styleName: z.string().nullable(),
  season: z.string().nullable(),
  garmentType: GarmentTypeSchema,
  productCategory: ProductCategorySchema,
  status: StyleStatusSchema,
  source: StyleSourceSchema,
  techpackPath: z.string().nullable(),
  techpackFileName: z.string().nullable(),
  extractedData: ExtractedTechPackSchema,
  missingFields: z.array(MissingFieldSchema),
  overrides: OverridesSchema,
  costingParams: CostingParamsSchema,
  costingResult: CostingResultSchema.nullable(),
  fobPerPc: z.number().nullable(),
  orderQty: z.number().int().nullable(),
  criticalGapCount: z.number().int().nonnegative(),
  warningGapCount: z.number().int().nonnegative(),
  costingSheetPath: z.string().nullable(),
  buyerEmail: BuyerEmailDraftSchema.nullable(),
  departmentDrafts: z.array(DepartmentPayloadSchema).nullable(),
  extractionModel: z.string().nullable(),
  extractionMs: z.number().int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const StyleListItemSchema = z.object({
  id: z.string(),
  styleNo: z.string(),
  buyer: z.string().nullable(),
  styleName: z.string().nullable(),
  garmentType: GarmentTypeSchema,
  productCategory: ProductCategorySchema,
  status: StyleStatusSchema,
  source: StyleSourceSchema.optional(),
  orderQty: z.number().int().nullable(),
  fobPerPc: z.number().nullable(),
  criticalGapCount: z.number().int().nonnegative(),
  warningGapCount: z.number().int().nonnegative(),
  isProvisional: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const RateCardRecordSchema = z.object({
  id: z.string(),
  rateKey: z.string().regex(/^[a-z0-9_]{3,64}$/),
  category: RateCategorySchema,
  itemName: z.string().min(1).max(120),
  description: z.string().nullable(),
  garmentType: z.enum(['knit', 'woven', 'both']),
  unit: RateUnitSchema,
  unitPrice: z.number().nonnegative(),
  currency: z.literal('USD'),
  supplier: z.string().nullable(),
  isActive: z.boolean(),
  notes: z.string().nullable(),
  updatedAt: z.string(),
});

export const RateCardInputSchema = z.object({
  rateKey: z
    .string()
    .regex(/^[a-z0-9_]{3,64}$/, 'Rate key must be 3–64 lowercase alphanumeric or underscore characters'),
  category: RateCategorySchema,
  itemName: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  garmentType: z.enum(['knit', 'woven', 'both']).default('both'),
  unit: RateUnitSchema,
  unitPrice: z
    .number()
    .min(0)
    .max(100000)
    .refine((v) => Math.abs(Math.round(v * 10000) - v * 10000) < 1e-6, {
      message: 'Unit price may have at most 4 decimal places',
    }),
  supplier: z.string().trim().max(120).nullable().optional(),
  isActive: z.boolean().optional().default(true),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const ContactRecordSchema = z.object({
  id: z.string(),
  department: DepartmentSchema,
  contactName: z.string().min(1).max(80),
  designation: z.string().nullable(),
  email: z.string().email().nullable(),
  whatsappE164: z
    .string()
    .regex(/^[1-9]\d{7,14}$/)
    .nullable(),
  prefersEmail: z.boolean(),
  prefersWhatsapp: z.boolean(),
  isPrimary: z.boolean(),
  isActive: z.boolean(),
  updatedAt: z.string(),
});

export const ContactInputSchema = z
  .object({
    department: DepartmentSchema,
    contactName: z.string().trim().min(1).max(80),
    designation: z.string().trim().max(120).nullable().optional(),
    email: z.string().trim().email().nullable().optional(),
    whatsappE164: z
      .string()
      .trim()
      .regex(/^[1-9]\d{7,14}$/, 'WhatsApp must be 8–15 E.164 digits without +')
      .nullable()
      .optional(),
    prefersEmail: z.boolean().default(true),
    prefersWhatsapp: z.boolean().default(true),
    isPrimary: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .refine((v) => !v.prefersEmail || Boolean(v.email), {
    message: 'Email address is required when Email channel is enabled',
    path: ['email'],
  })
  .refine((v) => !v.prefersWhatsapp || Boolean(v.whatsappE164), {
    message: 'WhatsApp number is required when WhatsApp channel is enabled',
    path: ['whatsappE164'],
  });

export const AuditLogRecordSchema = z.object({
  id: z.string(),
  styleId: z.string(),
  batchId: z.string().nullable(),
  eventType: AuditEventTypeSchema,
  department: DepartmentSchema.nullable(),
  channel: z.enum(['email', 'whatsapp', 'system']).nullable(),
  mode: DispatchModeSchema.nullable(),
  recipient: z.string().nullable(),
  subject: z.string().nullable(),
  messagePreview: z.string().nullable(),
  status: z.enum(['queued', 'sent', 'simulated', 'failed', 'info']),
  providerMessageId: z.string().nullable(),
  errorMessage: z.string().nullable(),
  idempotencyKey: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
});

export type StyleSource = z.infer<typeof StyleSourceSchema>;
export type BuyerEmailDraft = z.infer<typeof BuyerEmailDraftSchema>;
export type AuditEventType = z.infer<typeof AuditEventTypeSchema>;
export type RateCategory = z.infer<typeof RateCategorySchema>;
export type StyleRecord = z.infer<typeof StyleRecordSchema>;
export type StyleListItem = z.infer<typeof StyleListItemSchema>;
export type RateCardRecord = z.infer<typeof RateCardRecordSchema>;
export type RateCardInput = z.infer<typeof RateCardInputSchema>;
export type ContactRecord = z.infer<typeof ContactRecordSchema>;
export type ContactInput = z.infer<typeof ContactInputSchema>;
export type AuditLogRecord = z.infer<typeof AuditLogRecordSchema>;
