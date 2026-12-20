import { z } from 'zod';
import { ChannelSchema, DepartmentSchema, DispatchModeSchema } from './common';

export const PayloadTableSchema = z.object({
  title: z.string(),
  columns: z.array(z.string()),
  rows: z.array(z.array(z.union([z.string(), z.number()]))),
});

export const DeliveryStateSchema = z.enum([
  'idle',
  'queued',
  'sending',
  'sent',
  'simulated',
  'failed',
  'skipped',
]);

export const DepartmentSummaryItemSchema = z.object({
  label: z.string(),
  value: z.string(),
});

export const DepartmentRecipientsSchema = z.object({
  email: z.array(z.string().email()),
  whatsapp: z.array(z.string().regex(/^[1-9]\d{7,14}$/)),
});

export const DepartmentPayloadSchema = z.object({
  department: DepartmentSchema,
  title: z.string(),
  icon: z.string(),
  recipients: DepartmentRecipientsSchema,
  channels: z.object({
    email: z.boolean(),
    whatsapp: z.boolean(),
  }),
  subject: z.string().max(300),
  bodyText: z.string().max(8000),
  whatsappText: z.string().max(1500),
  bodyHtml: z.string(),
  summary: z.array(DepartmentSummaryItemSchema),
  tables: z.array(PayloadTableSchema),
  warnings: z.array(z.string()),
  approved: z.boolean(),
  edited: z.boolean(),
});

export const DispatchRequestSchema = z
  .object({
    batchId: z.string().uuid(),
    mode: DispatchModeSchema,
    department: DepartmentSchema,
    channels: z.array(ChannelSchema).min(1),
    recipients: DepartmentRecipientsSchema,
    subject: z.string().max(300),
    bodyText: z.string().max(8000),
    whatsappText: z.string().max(1500),
    bodyHtml: z.string(),
  })
  .superRefine((val, ctx) => {
    if (val.channels.includes('email')) {
      if (!val.subject.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['subject'],
          message: 'Email subject is required when Email channel is enabled',
        });
      }
      if (!val.bodyText.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bodyText'],
          message: 'Email body is required when Email channel is enabled',
        });
      }
    }
    if (val.channels.includes('whatsapp') && !val.whatsappText.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['whatsappText'],
        message: 'WhatsApp message is required when WhatsApp channel is enabled',
      });
    }
  });

export const ChannelResultSchema = z.object({
  channel: ChannelSchema,
  recipient: z.string(),
  status: z.enum(['sent', 'simulated', 'failed']),
  providerMessageId: z.string().nullable(),
  error: z.string().nullable(),
  deduplicated: z.boolean(),
});

export const DispatchResultSchema = z.object({
  department: DepartmentSchema,
  overall: z.enum(['sent', 'simulated', 'partial', 'failed']),
  results: z.array(ChannelResultSchema),
});

export type PayloadTable = z.infer<typeof PayloadTableSchema>;
export type DeliveryState = z.infer<typeof DeliveryStateSchema>;
export type DepartmentSummaryItem = z.infer<typeof DepartmentSummaryItemSchema>;
export type DepartmentRecipients = z.infer<typeof DepartmentRecipientsSchema>;
export type DepartmentPayload = z.infer<typeof DepartmentPayloadSchema>;
export type DispatchRequest = z.infer<typeof DispatchRequestSchema>;
export type ChannelResult = z.infer<typeof ChannelResultSchema>;
export type DispatchResult = z.infer<typeof DispatchResultSchema>;
