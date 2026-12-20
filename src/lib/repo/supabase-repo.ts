import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { StyleStatus } from '@/types/common';
import type {
  AuditLogRecord,
  ContactInput,
  ContactRecord,
  RateCardInput,
  RateCardRecord,
  StyleListItem,
  StyleRecord,
} from '@/types/db';
import type { ChecklistItem } from '@/types/gaps';
import { AppError } from '../api';
import type { Repo } from './types';

/* ---------- Explicit snake_case <-> camelCase row mappers ---------- */

function rowToStyle(row: Record<string, unknown>): StyleRecord {
  return {
    id: String(row.id),
    styleNo: String(row.style_no),
    buyer: (row.buyer as string | null) ?? null,
    styleName: (row.style_name as string | null) ?? null,
    season: (row.season as string | null) ?? null,
    garmentType: row.garment_type as StyleRecord['garmentType'],
    productCategory: row.product_category as StyleRecord['productCategory'],
    status: row.status as StyleRecord['status'],
    source: row.source as StyleRecord['source'],
    techpackPath: (row.techpack_path as string | null) ?? null,
    techpackFileName: (row.techpack_file_name as string | null) ?? null,
    extractedData: row.extracted_data as StyleRecord['extractedData'],
    missingFields: (row.missing_fields as StyleRecord['missingFields']) ?? [],
    overrides: (row.overrides as StyleRecord['overrides']) ?? {},
    costingParams: row.costing_params as StyleRecord['costingParams'],
    costingResult: (row.costing_result as StyleRecord['costingResult']) ?? null,
    fobPerPc:
      row.fob_per_pc !== null && row.fob_per_pc !== undefined
        ? Number(row.fob_per_pc)
        : null,
    orderQty:
      row.order_qty !== null && row.order_qty !== undefined
        ? Number(row.order_qty)
        : null,
    criticalGapCount: Number(row.critical_gap_count ?? 0),
    warningGapCount: Number(row.warning_gap_count ?? 0),
    costingSheetPath: (row.costing_sheet_path as string | null) ?? null,
    buyerEmail: (row.buyer_email as StyleRecord['buyerEmail']) ?? null,
    departmentDrafts:
      (row.department_drafts as StyleRecord['departmentDrafts']) ?? null,
    extractionModel: (row.extraction_model as string | null) ?? null,
    extractionMs:
      row.extraction_ms !== null && row.extraction_ms !== undefined
        ? Number(row.extraction_ms)
        : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function stylePatchToRow(
  data: Partial<Omit<StyleRecord, 'id' | 'createdAt'>>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (data.styleNo !== undefined) row.style_no = data.styleNo;
  if (data.buyer !== undefined) row.buyer = data.buyer;
  if (data.styleName !== undefined) row.style_name = data.styleName;
  if (data.season !== undefined) row.season = data.season;
  if (data.garmentType !== undefined) row.garment_type = data.garmentType;
  if (data.productCategory !== undefined)
    row.product_category = data.productCategory;
  if (data.status !== undefined) row.status = data.status;
  if (data.source !== undefined) row.source = data.source;
  if (data.techpackPath !== undefined) row.techpack_path = data.techpackPath;
  if (data.techpackFileName !== undefined)
    row.techpack_file_name = data.techpackFileName;
  if (data.extractedData !== undefined) row.extracted_data = data.extractedData;
  if (data.missingFields !== undefined) row.missing_fields = data.missingFields;
  if (data.overrides !== undefined) row.overrides = data.overrides;
  if (data.costingParams !== undefined) row.costing_params = data.costingParams;
  if (data.costingResult !== undefined) row.costing_result = data.costingResult;
  if (data.fobPerPc !== undefined) row.fob_per_pc = data.fobPerPc;
  if (data.orderQty !== undefined) row.order_qty = data.orderQty;
  if (data.criticalGapCount !== undefined)
    row.critical_gap_count = data.criticalGapCount;
  if (data.warningGapCount !== undefined)
    row.warning_gap_count = data.warningGapCount;
  if (data.costingSheetPath !== undefined)
    row.costing_sheet_path = data.costingSheetPath;
  if (data.buyerEmail !== undefined) row.buyer_email = data.buyerEmail;
  if (data.departmentDrafts !== undefined)
    row.department_drafts = data.departmentDrafts;
  if (data.extractionModel !== undefined)
    row.extraction_model = data.extractionModel;
  if (data.extractionMs !== undefined) row.extraction_ms = data.extractionMs;
  return row;
}

function rowToRate(row: Record<string, unknown>): RateCardRecord {
  return {
    id: String(row.id),
    rateKey: String(row.rate_key),
    category: row.category as RateCardRecord['category'],
    itemName: String(row.item_name),
    description: (row.description as string | null) ?? null,
    garmentType: row.garment_type as RateCardRecord['garmentType'],
    unit: row.unit as RateCardRecord['unit'],
    unitPrice: Number(row.unit_price),
    currency: 'USD',
    supplier: (row.supplier as string | null) ?? null,
    isActive: Boolean(row.is_active),
    notes: (row.notes as string | null) ?? null,
    updatedAt: String(row.updated_at),
  };
}

function rowToContact(row: Record<string, unknown>): ContactRecord {
  return {
    id: String(row.id),
    department: row.department as ContactRecord['department'],
    contactName: String(row.contact_name),
    designation: (row.designation as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    whatsappE164: (row.whatsapp_e164 as string | null) ?? null,
    prefersEmail: Boolean(row.prefers_email),
    prefersWhatsapp: Boolean(row.prefers_whatsapp),
    isPrimary: Boolean(row.is_primary),
    isActive: Boolean(row.is_active),
    updatedAt: String(row.updated_at),
  };
}

function rowToChecklist(row: Record<string, unknown>): ChecklistItem {
  return {
    id: String(row.id),
    fieldKey: String(row.field_key),
    label: String(row.label),
    garmentType: row.garment_type as ChecklistItem['garmentType'],
    severity: row.severity as ChecklistItem['severity'],
    jsonPaths: (row.json_paths as string[]) ?? [],
    appliesWhen: (row.applies_when as ChecklistItem['appliesWhen']) ?? null,
    inputType: row.input_type as ChecklistItem['inputType'],
    defaultValue: row.default_value ?? null,
    unit: (row.unit as string | null) ?? null,
    department: row.department as ChecklistItem['department'],
    impactsCosting: Boolean(row.impacts_costing),
    buyerQuestion: String(row.buyer_question),
    sortOrder: Number(row.sort_order ?? 100),
    isActive: Boolean(row.is_active),
  };
}

function rowToLog(row: Record<string, unknown>): AuditLogRecord {
  return {
    id: String(row.id),
    styleId: String(row.style_id),
    batchId: (row.batch_id as string | null) ?? null,
    eventType: row.event_type as AuditLogRecord['eventType'],
    department: (row.department as AuditLogRecord['department']) ?? null,
    channel: (row.channel as AuditLogRecord['channel']) ?? null,
    mode: (row.mode as AuditLogRecord['mode']) ?? null,
    recipient: (row.recipient as string | null) ?? null,
    subject: (row.subject as string | null) ?? null,
    messagePreview: (row.message_preview as string | null) ?? null,
    status: row.status as AuditLogRecord['status'],
    providerMessageId: (row.provider_message_id as string | null) ?? null,
    errorMessage: (row.error_message as string | null) ?? null,
    idempotencyKey: (row.idempotency_key as string | null) ?? null,
    metadata: (row.metadata as Record<string, unknown>) ?? {},
    createdAt: String(row.created_at),
  };
}

export class SupabaseRepo implements Repo {
  readonly kind = 'supabase' as const;

  constructor(private readonly db: SupabaseClient) {}

  async listStyles(opts?: {
    limit?: number;
    status?: StyleStatus;
    search?: string;
  }): Promise<StyleListItem[]> {
    const limit = Math.min(opts?.limit ?? 50, 200);
    let query = this.db
      .from('style_orders')
      .select(
        'id, style_no, buyer, style_name, garment_type, product_category, status, source, order_qty, fob_per_pc, critical_gap_count, warning_gap_count, is_provisional:costing_result->isProvisional, created_at, updated_at',
      )
      .order('created_at', { ascending: false })
      .limit(limit);

    if (opts?.status) {
      query = query.eq('status', opts.status);
    }
    if (opts?.search?.trim()) {
      const q = opts.search.trim().replace(/[,%()]/g, '');
      query = query.or(
        `style_no.ilike.%${q}%,buyer.ilike.%${q}%,style_name.ilike.%${q}%`,
      );
    }

    const { data, error } = await query;
    if (error) {
      throw new AppError('DB_ERROR', `Failed to list styles: ${error.message}`);
    }

    return (data ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      return {
        id: String(r.id),
        styleNo: String(r.style_no),
        buyer: (r.buyer as string | null) ?? null,
        styleName: (r.style_name as string | null) ?? null,
        garmentType: r.garment_type as StyleListItem['garmentType'],
        productCategory: r.product_category as StyleListItem['productCategory'],
        status: r.status as StyleListItem['status'],
        source: r.source as StyleListItem['source'],
        orderQty:
          r.order_qty !== null && r.order_qty !== undefined
            ? Number(r.order_qty)
            : null,
        fobPerPc:
          r.fob_per_pc !== null && r.fob_per_pc !== undefined
            ? Number(r.fob_per_pc)
            : null,
        criticalGapCount: Number(r.critical_gap_count ?? 0),
        warningGapCount: Number(r.warning_gap_count ?? 0),
        isProvisional: r.is_provisional === true || r.is_provisional === 'true',
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      };
    });
  }

  async getStyle(id: string): Promise<StyleRecord | null> {
    const { data, error } = await this.db
      .from('style_orders')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      if (error.code === '22P02') return null;
      throw new AppError('DB_ERROR', `Failed to load style: ${error.message}`);
    }
    return data ? rowToStyle(data as Record<string, unknown>) : null;
  }

  async createStyle(
    data: Omit<StyleRecord, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<StyleRecord> {
    const payload = stylePatchToRow(data);
    const { data: created, error } = await this.db
      .from('style_orders')
      .insert(payload)
      .select('*')
      .single();

    if (error || !created) {
      throw new AppError(
        'DB_ERROR',
        `Failed to create style: ${error?.message ?? 'unknown'}`,
      );
    }
    return rowToStyle(created as Record<string, unknown>);
  }

  async updateStyle(
    id: string,
    patch: Partial<Omit<StyleRecord, 'id' | 'createdAt'>>,
    expectedUpdatedAt?: string,
  ): Promise<StyleRecord> {
    const row = stylePatchToRow(patch);
    let query = this.db.from('style_orders').update(row).eq('id', id);
    if (expectedUpdatedAt) {
      query = query.eq('updated_at', expectedUpdatedAt);
    }

    const { data, error } = await query.select('*').maybeSingle();
    if (error) {
      throw new AppError('DB_ERROR', `Failed to update style: ${error.message}`);
    }
    if (!data) {
      if (expectedUpdatedAt) {
        const exists = await this.getStyle(id);
        if (exists) {
          throw new AppError(
            'CONFLICT',
            'This style was updated elsewhere — please reload latest state',
          );
        }
      }
      throw new AppError('NOT_FOUND', `Style ${id} not found`);
    }
    return rowToStyle(data as Record<string, unknown>);
  }

  async deleteStyle(id: string): Promise<void> {
    const { error, count } = await this.db
      .from('style_orders')
      .delete({ count: 'exact' })
      .eq('id', id);

    if (error) {
      throw new AppError('DB_ERROR', `Failed to delete style: ${error.message}`);
    }
    if (count === 0) {
      throw new AppError('NOT_FOUND', `Style ${id} not found`);
    }
  }

  async listRates(opts?: { activeOnly?: boolean }): Promise<RateCardRecord[]> {
    let query = this.db
      .from('rate_cards')
      .select('*')
      .order('category', { ascending: true })
      .order('item_name', { ascending: true });

    if (opts?.activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) {
      throw new AppError('DB_ERROR', `Failed to list rates: ${error.message}`);
    }
    return (data ?? []).map((r) => rowToRate(r as Record<string, unknown>));
  }

  async createRate(data: RateCardInput): Promise<RateCardRecord> {
    const { data: created, error } = await this.db
      .from('rate_cards')
      .insert({
        rate_key: data.rateKey,
        category: data.category,
        item_name: data.itemName,
        description: data.description ?? null,
        garment_type: data.garmentType ?? 'both',
        unit: data.unit,
        unit_price: data.unitPrice,
        supplier: data.supplier ?? null,
        is_active: data.isActive ?? true,
        notes: data.notes ?? null,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError(
          'DUPLICATE',
          `Rate key "${data.rateKey}" already exists`,
        );
      }
      throw new AppError('DB_ERROR', `Failed to create rate: ${error.message}`);
    }
    return rowToRate(created as Record<string, unknown>);
  }

  async updateRate(
    id: string,
    patch: Partial<RateCardInput>,
  ): Promise<RateCardRecord> {
    if (patch.rateKey) {
      const { data: existing } = await this.db
        .from('rate_cards')
        .select('rate_key')
        .eq('id', id)
        .maybeSingle();
      if (existing && existing.rate_key !== patch.rateKey) {
        throw new AppError('VALIDATION_ERROR', 'rateKey is immutable');
      }
    }

    const row: Record<string, unknown> = {};
    if (patch.category !== undefined) row.category = patch.category;
    if (patch.itemName !== undefined) row.item_name = patch.itemName;
    if (patch.description !== undefined) row.description = patch.description;
    if (patch.garmentType !== undefined) row.garment_type = patch.garmentType;
    if (patch.unit !== undefined) row.unit = patch.unit;
    if (patch.unitPrice !== undefined) row.unit_price = patch.unitPrice;
    if (patch.supplier !== undefined) row.supplier = patch.supplier;
    if (patch.isActive !== undefined) row.is_active = patch.isActive;
    if (patch.notes !== undefined) row.notes = patch.notes;

    const { data, error } = await this.db
      .from('rate_cards')
      .update(row)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new AppError('DB_ERROR', `Failed to update rate: ${error.message}`);
    }
    if (!data) {
      throw new AppError('NOT_FOUND', `Rate card ${id} not found`);
    }
    return rowToRate(data as Record<string, unknown>);
  }

  async deleteRate(id: string): Promise<RateCardRecord> {
    return this.updateRate(id, { isActive: false });
  }

  async listContacts(opts?: { activeOnly?: boolean }): Promise<ContactRecord[]> {
    let query = this.db
      .from('department_contacts')
      .select('*')
      .order('department', { ascending: true })
      .order('is_primary', { ascending: false });

    if (opts?.activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) {
      throw new AppError(
        'DB_ERROR',
        `Failed to list contacts: ${error.message}`,
      );
    }
    return (data ?? []).map((r) => rowToContact(r as Record<string, unknown>));
  }

  async createContact(data: ContactInput): Promise<ContactRecord> {
    if (data.isPrimary && data.isActive !== false) {
      await this.db
        .from('department_contacts')
        .update({ is_primary: false })
        .eq('department', data.department)
        .eq('is_primary', true);
    }

    const { data: created, error } = await this.db
      .from('department_contacts')
      .insert({
        department: data.department,
        contact_name: data.contactName,
        designation: data.designation ?? null,
        email: data.email ?? null,
        whatsapp_e164: data.whatsappE164 ?? null,
        prefers_email: data.prefersEmail ?? true,
        prefers_whatsapp: data.prefersWhatsapp ?? true,
        is_primary: data.isPrimary ?? false,
        is_active: data.isActive ?? true,
      })
      .select('*')
      .single();

    if (error || !created) {
      throw new AppError(
        'DB_ERROR',
        `Failed to create contact: ${error?.message ?? 'unknown'}`,
      );
    }
    return rowToContact(created as Record<string, unknown>);
  }

  async updateContact(
    id: string,
    patch: Partial<ContactInput>,
  ): Promise<ContactRecord> {
    const { data: existingRow, error: fetchErr } = await this.db
      .from('department_contacts')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) {
      throw new AppError(
        'DB_ERROR',
        `Failed to load contact: ${fetchErr.message}`,
      );
    }
    if (!existingRow) {
      throw new AppError('NOT_FOUND', `Contact ${id} not found`);
    }

    const existing = rowToContact(existingRow as Record<string, unknown>);
    const nextDept = patch.department ?? existing.department;
    const nextPrimary = patch.isPrimary ?? existing.isPrimary;
    const nextActive = patch.isActive ?? existing.isActive;
    const nextEmail = patch.email !== undefined ? patch.email : existing.email;
    const nextWa =
      patch.whatsappE164 !== undefined
        ? patch.whatsappE164
        : existing.whatsappE164;

    let nextPrefEmail = patch.prefersEmail ?? existing.prefersEmail;
    let nextPrefWa = patch.prefersWhatsapp ?? existing.prefersWhatsapp;

    // Auto-disable channel preference when its address is explicitly cleared
    if (patch.email === null && patch.prefersEmail === undefined) {
      nextPrefEmail = false;
    }
    if (patch.whatsappE164 === null && patch.prefersWhatsapp === undefined) {
      nextPrefWa = false;
    }

    if (nextPrefEmail && !nextEmail) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Email address is required when Email channel is enabled',
      );
    }
    if (nextPrefWa && !nextWa) {
      throw new AppError(
        'VALIDATION_ERROR',
        'WhatsApp number is required when WhatsApp channel is enabled',
      );
    }

    if (nextPrimary && nextActive) {
      await this.db
        .from('department_contacts')
        .update({ is_primary: false })
        .eq('department', nextDept)
        .eq('is_primary', true)
        .neq('id', id);
    }

    const row: Record<string, unknown> = {};
    if (patch.department !== undefined) row.department = patch.department;
    if (patch.contactName !== undefined) row.contact_name = patch.contactName;
    if (patch.designation !== undefined) row.designation = patch.designation;
    if (patch.email !== undefined) row.email = patch.email;
    if (patch.whatsappE164 !== undefined) row.whatsapp_e164 = patch.whatsappE164;
    if (nextPrefEmail !== existing.prefersEmail || patch.prefersEmail !== undefined) {
      row.prefers_email = nextPrefEmail;
    }
    if (nextPrefWa !== existing.prefersWhatsapp || patch.prefersWhatsapp !== undefined) {
      row.prefers_whatsapp = nextPrefWa;
    }
    if (patch.isPrimary !== undefined) row.is_primary = patch.isPrimary;
    if (patch.isActive !== undefined) row.is_active = patch.isActive;

    const { data, error } = await this.db
      .from('department_contacts')
      .update(row)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !data) {
      throw new AppError(
        'DB_ERROR',
        `Failed to update contact: ${error?.message ?? 'unknown'}`,
      );
    }
    return rowToContact(data as Record<string, unknown>);
  }

  async deleteContact(id: string): Promise<void> {
    const { error, count } = await this.db
      .from('department_contacts')
      .delete({ count: 'exact' })
      .eq('id', id);

    if (error) {
      throw new AppError(
        'DB_ERROR',
        `Failed to delete contact: ${error.message}`,
      );
    }
    if (count === 0) {
      throw new AppError('NOT_FOUND', `Contact ${id} not found`);
    }
  }

  async listChecklist(): Promise<ChecklistItem[]> {
    const { data, error } = await this.db
      .from('missing_checklists')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      throw new AppError(
        'DB_ERROR',
        `Failed to load checklists: ${error.message}`,
      );
    }
    return (data ?? []).map((r) => rowToChecklist(r as Record<string, unknown>));
  }

  async appendLog(
    entry: Omit<AuditLogRecord, 'id' | 'createdAt'>,
  ): Promise<AuditLogRecord> {
    const { data, error } = await this.db
      .from('dispatch_logs')
      .insert({
        style_id: entry.styleId,
        batch_id: entry.batchId,
        event_type: entry.eventType,
        department: entry.department,
        channel: entry.channel,
        mode: entry.mode,
        recipient: entry.recipient,
        subject: entry.subject,
        message_preview: entry.messagePreview,
        status: entry.status,
        provider_message_id: entry.providerMessageId,
        error_message: entry.errorMessage,
        idempotency_key: entry.idempotencyKey,
        metadata: entry.metadata,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError('DUPLICATE', 'Duplicate idempotency key');
      }
      throw new AppError('DB_ERROR', `Failed to append log: ${error.message}`);
    }
    return rowToLog(data as Record<string, unknown>);
  }

  async findLogByIdempotencyKey(key: string): Promise<AuditLogRecord | null> {
    const { data, error } = await this.db
      .from('dispatch_logs')
      .select('*')
      .eq('idempotency_key', key)
      .maybeSingle();

    if (error) {
      throw new AppError('DB_ERROR', `Failed to lookup log: ${error.message}`);
    }
    return data ? rowToLog(data as Record<string, unknown>) : null;
  }

  async listLogs(styleId: string): Promise<AuditLogRecord[]> {
    const { data, error } = await this.db
      .from('dispatch_logs')
      .select('*')
      .eq('style_id', styleId)
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      throw new AppError('DB_ERROR', `Failed to list logs: ${error.message}`);
    }
    return (data ?? []).map((r) => rowToLog(r as Record<string, unknown>));
  }

  async countDispatchesSince(iso: string): Promise<number> {
    const { count, error } = await this.db
      .from('dispatch_logs')
      .select('id', { count: 'exact', head: true })
      .eq('event_type', 'dispatch_attempt')
      .in('status', ['sent', 'simulated'])
      .gte('created_at', iso);

    if (error) {
      throw new AppError(
        'DB_ERROR',
        `Failed to count dispatches: ${error.message}`,
      );
    }
    return count ?? 0;
  }

  async createSignedUploadUrl(
    bucket: 'techpacks',
    path: string,
  ): Promise<{ path: string; token: string; signedUrl: string } | null> {
    const { data, error } = await this.db.storage
      .from(bucket)
      .createSignedUploadUrl(path);

    if (error || !data) {
      throw new AppError(
        'STORAGE_ERROR',
        `Failed to sign upload URL: ${error?.message ?? 'unknown'}`,
      );
    }
    return {
      path: data.path,
      token: data.token,
      signedUrl: data.signedUrl,
    };
  }

  async createSignedUrl(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
    expiresInSec: number,
  ): Promise<string | null> {
    const { data, error } = await this.db.storage
      .from(bucket)
      .createSignedUrl(path, expiresInSec);

    if (error || !data) {
      throw new AppError(
        'STORAGE_ERROR',
        `Failed to sign preview URL: ${error?.message ?? 'unknown'}`,
      );
    }
    return data.signedUrl;
  }

  async uploadFile(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
    data: Uint8Array,
    contentType: string,
  ): Promise<string | null> {
    const { error } = await this.db.storage
      .from(bucket)
      .upload(path, data, { contentType, upsert: true });

    if (error) {
      throw new AppError(
        'STORAGE_ERROR',
        `Failed to upload file: ${error.message}`,
      );
    }
    return path;
  }

  async downloadFile(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
  ): Promise<Uint8Array | null> {
    const { data, error } = await this.db.storage.from(bucket).download(path);
    if (error || !data) {
      throw new AppError(
        'STORAGE_ERROR',
        `Failed to download file: ${error?.message ?? 'unknown'}`,
      );
    }
    const buf = await data.arrayBuffer();
    return new Uint8Array(buf);
  }

  async deleteFile(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
  ): Promise<void> {
    await this.db.storage.from(bucket).remove([path]);
  }
}
