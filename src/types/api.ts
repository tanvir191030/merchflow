import { z } from 'zod';
import {
  DepartmentSchema,
  DispatchModeSchema,
  StyleStatusSchema,
} from './common';
import {
  KnitAllowancesCmSchema,
  RateUnitSchema,
  TrimLineParamSchema,
  WovenAllowancesInSchema,
} from './costing';
import {
  BuyerEmailDraftSchema,
  RateCategorySchema,
  StyleListItemSchema,
} from './db';
import { DepartmentPayloadSchema } from './department';

export const ErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'INVALID_FILE',
  'PAYLOAD_TOO_LARGE',
  'NOT_FOUND',
  'CONFLICT',
  'DUPLICATE',
  'DISPATCH_NOT_CONFIGURED',
  'EXTRACTION_INVALID',
  'RATE_LIMITED',
  'GEMINI_ERROR',
  'STORAGE_ERROR',
  'DB_ERROR',
  'INTERNAL',
]);

export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export type ApiOk<T> = {
  ok: true;
  data: T;
  notice?: string;
};

export type ApiErr = {
  ok: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
};

export type ApiResponse<T> = ApiOk<T> | ApiErr;

/* ---------- Capabilities & Health ---------- */

export const CapabilitiesSchema = z.object({
  supabase: z.boolean(),
  gemini: z.boolean(),
  smtp: z.boolean(),
  whatsapp: z.boolean(),
  liveDispatchAvailable: z.boolean(),
  demoMode: z.boolean(),
});

export const HealthResponseSchema = z.object({
  capabilities: CapabilitiesSchema,
  dispatchDefaultMode: DispatchModeSchema,
  model: z.string(),
  version: z.string(),
});

/* ---------- Dashboard ---------- */

export const DashboardKpisSchema = z.object({
  totalStyles: z.number().int().nonnegative(),
  avgFobPerPc: z.number().nullable(),
  openCriticalGaps: z.number().int().nonnegative(),
  dispatches7d: z.number().int().nonnegative(),
});

export const DashboardResponseSchema = z.object({
  kpis: DashboardKpisSchema,
  recent: z.array(StyleListItemSchema),
});

/* ---------- Upload & Parse ---------- */

export const MAX_PDF_BYTES = 26_214_400; // 25 MiB

export const UploadSignRequestSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  sizeBytes: z.number().int().positive(),
  contentType: z.literal('application/pdf'),
});

export const UploadSignResponseSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('supabase'),
    path: z.string(),
    token: z.string(),
    signedUrl: z.string(),
  }),
  z.object({
    mode: z.literal('local'),
  }),
]);

export const ParseJsonRequestSchema = z.object({
  storagePath: z.string().min(1),
  fileName: z.string().trim().min(1).max(200),
});

export const ParseResponseSchema = z.object({
  styleId: z.string(),
  source: z.enum(['gemini', 'demo-fallback']),
  extractionMs: z.number().int().nonnegative(),
  gapSummary: z.object({
    critical: z.number().int().nonnegative(),
    warning: z.number().int().nonnegative(),
  }),
  fobPerPc: z.number().nullable(),
  isProvisional: z.boolean(),
});

export const DemoResponseSchema = z.object({
  styleId: z.string(),
});

/* ---------- Style PATCH ---------- */

export const StyleOverridePatchValueSchema = z
  .object({
    value: z.unknown(),
    note: z.string().max(300).nullable().optional(),
  })
  .nullable();

export const CostingParamsPatchSchema = z.object({
  baseSize: z.string().nullable().optional(),
  knit: z
    .object({
      allowancesCm: KnitAllowancesCmSchema.partial().optional(),
      cuttingWastagePct: z.number().min(0).max(30).optional(),
      processLossPct: z.number().min(0).max(40).optional(),
      mainGsmOverride: z.number().min(80).max(600).nullable().optional(),
      ribGsmOverride: z.number().min(80).max(600).nullable().optional(),
      mainYarnRateKey: z.string().optional(),
      mainKnittingRateKey: z.string().optional(),
      ribYarnRateKey: z.string().nullable().optional(),
      ribKnittingRateKey: z.string().nullable().optional(),
    })
    .optional(),
  woven: z
    .object({
      mode: z.enum(['estimate', 'marker']).optional(),
      allowancesIn: WovenAllowancesInSchema.partial().optional(),
      usableWidthInOverride: z.number().min(20).max(120).nullable().optional(),
      markerEfficiencyPct: z.number().min(50).max(95).optional(),
      markerLengthIn: z.number().positive().nullable().optional(),
      garmentsPerMarker: z.number().int().positive().nullable().optional(),
      wastagePct: z.number().min(0).max(30).optional(),
      fabricRateKey: z.string().optional(),
    })
    .optional(),
  trimsWastagePct: z.number().min(0).max(20).optional(),
  threadWastagePct: z.number().min(0).max(40).optional(),
  trimLines: z.array(TrimLineParamSchema).optional(),
  cmRateKey: z.string().optional(),
  cmPerDzOverride: z.number().min(0).nullable().optional(),
  commercialPct: z.number().min(0).max(20).optional(),
  marginPct: z.number().min(0).max(50).optional(),
});

export const StylePatchSchema = z
  .object({
    expectedUpdatedAt: z.string().optional(),
    overrides: z.record(z.string(), StyleOverridePatchValueSchema).optional(),
    missingFieldFlags: z
      .record(z.string(), z.object({ includeInBuyerEmail: z.boolean() }))
      .optional(),
    params: CostingParamsPatchSchema.optional(),
    refreshRates: z.boolean().optional(),
    buyerEmail: BuyerEmailDraftSchema.optional(),
    departmentDrafts: z.array(DepartmentPayloadSchema).optional(),
    status: StyleStatusSchema.optional(),
  })
  .refine(
    (v) =>
      v.overrides !== undefined ||
      v.missingFieldFlags !== undefined ||
      v.params !== undefined ||
      v.refreshRates === true ||
      v.buyerEmail !== undefined ||
      v.departmentDrafts !== undefined ||
      v.status !== undefined,
    { message: 'At least one updatable field must be provided' },
  );

/* ---------- Buyer Email & Techpack URL ---------- */

export const BuyerEmailRequestSchema = z.object({
  polish: z.boolean().default(false),
});

export const BuyerEmailResponseSchema = z.object({
  subject: z.string(),
  bodyText: z.string(),
  polished: z.boolean(),
});

export const TechpackUrlResponseSchema = z.object({
  url: z.string().nullable(),
  expiresInSec: z.number().int().positive(),
});

/* ---------- Rate Card & Contact PATCH ---------- */

export const RateCardPatchSchema = z.object({
  rateKey: z.string().optional(),
  category: RateCategorySchema.optional(),
  itemName: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  garmentType: z.enum(['knit', 'woven', 'both']).optional(),
  unit: RateUnitSchema.optional(),
  unitPrice: z
    .number()
    .min(0)
    .max(100000)
    .refine((v) => Math.abs(Math.round(v * 10000) - v * 10000) < 1e-6, {
      message: 'Unit price may have at most 4 decimal places',
    })
    .optional(),
  supplier: z.string().trim().max(120).nullable().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const ContactPatchSchema = z.object({
  department: DepartmentSchema.optional(),
  contactName: z.string().trim().min(1).max(80).optional(),
  designation: z.string().trim().max(120).nullable().optional(),
  email: z.string().trim().email().nullable().optional(),
  whatsappE164: z
    .string()
    .trim()
    .regex(/^[1-9]\d{7,14}$/, 'WhatsApp must be 8–15 E.164 digits without +')
    .nullable()
    .optional(),
  prefersEmail: z.boolean().optional(),
  prefersWhatsapp: z.boolean().optional(),
  isPrimary: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export type Capabilities = z.infer<typeof CapabilitiesSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type DashboardKpis = z.infer<typeof DashboardKpisSchema>;
export type DashboardResponse = z.infer<typeof DashboardResponseSchema>;
export type UploadSignRequest = z.infer<typeof UploadSignRequestSchema>;
export type UploadSignResponse = z.infer<typeof UploadSignResponseSchema>;
export type ParseJsonRequest = z.infer<typeof ParseJsonRequestSchema>;
export type ParseResponse = z.infer<typeof ParseResponseSchema>;
export type DemoResponse = z.infer<typeof DemoResponseSchema>;
export type CostingParamsPatch = z.infer<typeof CostingParamsPatchSchema>;
export type StylePatch = z.infer<typeof StylePatchSchema>;
export type BuyerEmailRequest = z.infer<typeof BuyerEmailRequestSchema>;
export type BuyerEmailResponse = z.infer<typeof BuyerEmailResponseSchema>;
export type TechpackUrlResponse = z.infer<typeof TechpackUrlResponseSchema>;
export type RateCardPatch = z.infer<typeof RateCardPatchSchema>;
export type ContactPatch = z.infer<typeof ContactPatchSchema>;
