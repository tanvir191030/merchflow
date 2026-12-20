import 'server-only';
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
import { SEED_CHECKLIST, SEED_CONTACTS, SEED_RATE_CARDS } from '../seed-data';
import type { Repo } from './types';

interface StoredFile {
  bytes: Uint8Array;
  contentType: string;
  styleId?: string;
}

interface MemoryStore {
  styles: Map<string, StyleRecord>;
  rates: RateCardRecord[];
  contacts: ContactRecord[];
  checklist: ChecklistItem[];
  logs: AuditLogRecord[];
  files: Map<string, StoredFile>;
}

const MAX_MEMORY_FILES = 5;

declare global {
  var __MERCHFLOW_MEMORY__: MemoryStore | undefined;
}

function getStore(): MemoryStore {
  if (!globalThis.__MERCHFLOW_MEMORY__) {
    globalThis.__MERCHFLOW_MEMORY__ = {
      styles: new Map(),
      rates: structuredClone(SEED_RATE_CARDS),
      contacts: structuredClone(SEED_CONTACTS),
      checklist: structuredClone(SEED_CHECKLIST),
      logs: [],
      files: new Map(),
    };
  }
  return globalThis.__MERCHFLOW_MEMORY__;
}

function toListItem(s: StyleRecord): StyleListItem {
  return {
    id: s.id,
    styleNo: s.styleNo,
    buyer: s.buyer,
    styleName: s.styleName,
    garmentType: s.garmentType,
    productCategory: s.productCategory,
    status: s.status,
    source: s.source,
    orderQty: s.orderQty,
    fobPerPc: s.fobPerPc,
    criticalGapCount: s.criticalGapCount,
    warningGapCount: s.warningGapCount,
    isProvisional: Boolean(s.costingResult?.isProvisional),
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

export class MemoryRepo implements Repo {
  readonly kind = 'memory' as const;

  private static _instance: MemoryRepo | null = null;

  static instance(): MemoryRepo {
    if (!MemoryRepo._instance) {
      MemoryRepo._instance = new MemoryRepo();
    }
    return MemoryRepo._instance;
  }

  async listStyles(opts?: {
    limit?: number;
    status?: StyleStatus;
    search?: string;
  }): Promise<StyleListItem[]> {
    const store = getStore();
    let items = Array.from(store.styles.values());

    if (opts?.status) {
      items = items.filter((s) => s.status === opts.status);
    }
    if (opts?.search?.trim()) {
      const q = opts.search.trim().toLowerCase();
      items = items.filter(
        (s) =>
          s.styleNo.toLowerCase().includes(q) ||
          (s.buyer ?? '').toLowerCase().includes(q) ||
          (s.styleName ?? '').toLowerCase().includes(q),
      );
    }

    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const limit = Math.min(opts?.limit ?? 50, 200);
    return items.slice(0, limit).map(toListItem);
  }

  async getStyle(id: string): Promise<StyleRecord | null> {
    const found = getStore().styles.get(id);
    return found ? structuredClone(found) : null;
  }

  async createStyle(
    data: Omit<StyleRecord, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<StyleRecord> {
    const now = new Date().toISOString();
    const record: StyleRecord = {
      ...structuredClone(data),
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    getStore().styles.set(record.id, record);
    return structuredClone(record);
  }

  async updateStyle(
    id: string,
    patch: Partial<Omit<StyleRecord, 'id' | 'createdAt'>>,
    expectedUpdatedAt?: string,
  ): Promise<StyleRecord> {
    const store = getStore();
    const existing = store.styles.get(id);
    if (!existing) {
      throw new AppError('NOT_FOUND', `Style ${id} not found`);
    }
    if (expectedUpdatedAt && existing.updatedAt !== expectedUpdatedAt) {
      throw new AppError(
        'CONFLICT',
        'This style was updated elsewhere — please reload latest state',
      );
    }

    const updated: StyleRecord = {
      ...existing,
      ...structuredClone(patch),
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    store.styles.set(id, updated);
    return structuredClone(updated);
  }

  async deleteStyle(id: string): Promise<void> {
    const store = getStore();
    const existing = store.styles.get(id);
    if (!existing) {
      throw new AppError('NOT_FOUND', `Style ${id} not found`);
    }
    store.styles.delete(id);
    store.logs = store.logs.filter((l) => l.styleId !== id);
    if (existing.techpackPath) {
      store.files.delete(`techpacks:${existing.techpackPath}`);
    }
    if (existing.costingSheetPath) {
      store.files.delete(`costing-sheets:${existing.costingSheetPath}`);
    }
  }

  async listRates(opts?: { activeOnly?: boolean }): Promise<RateCardRecord[]> {
    let rows = getStore().rates;
    if (opts?.activeOnly) {
      rows = rows.filter((r) => r.isActive);
    }
    return structuredClone(
      [...rows].sort(
        (a, b) =>
          a.category.localeCompare(b.category) ||
          a.itemName.localeCompare(b.itemName),
      ),
    );
  }

  async createRate(data: RateCardInput): Promise<RateCardRecord> {
    const store = getStore();
    if (store.rates.some((r) => r.rateKey === data.rateKey)) {
      throw new AppError(
        'DUPLICATE',
        `Rate key "${data.rateKey}" already exists`,
      );
    }
    const rec: RateCardRecord = {
      id: crypto.randomUUID(),
      rateKey: data.rateKey,
      category: data.category,
      itemName: data.itemName,
      description: data.description ?? null,
      garmentType: data.garmentType ?? 'both',
      unit: data.unit,
      unitPrice: data.unitPrice,
      currency: 'USD',
      supplier: data.supplier ?? null,
      isActive: data.isActive ?? true,
      notes: data.notes ?? null,
      updatedAt: new Date().toISOString(),
    };
    store.rates.push(rec);
    return structuredClone(rec);
  }

  async updateRate(
    id: string,
    patch: Partial<RateCardInput>,
  ): Promise<RateCardRecord> {
    const store = getStore();
    const idx = store.rates.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new AppError('NOT_FOUND', `Rate card ${id} not found`);
    }
    const existing = store.rates[idx];
    if (patch.rateKey && patch.rateKey !== existing.rateKey) {
      throw new AppError('VALIDATION_ERROR', 'rateKey is immutable');
    }

    const updated: RateCardRecord = {
      ...existing,
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.itemName !== undefined ? { itemName: patch.itemName } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description ?? null }
        : {}),
      ...(patch.garmentType !== undefined
        ? { garmentType: patch.garmentType }
        : {}),
      ...(patch.unit !== undefined ? { unit: patch.unit } : {}),
      ...(patch.unitPrice !== undefined ? { unitPrice: patch.unitPrice } : {}),
      ...(patch.supplier !== undefined ? { supplier: patch.supplier ?? null } : {}),
      ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes ?? null } : {}),
      updatedAt: new Date().toISOString(),
    };
    store.rates[idx] = updated;
    return structuredClone(updated);
  }

  async deleteRate(id: string): Promise<RateCardRecord> {
    return this.updateRate(id, { isActive: false });
  }

  async listContacts(opts?: { activeOnly?: boolean }): Promise<ContactRecord[]> {
    let rows = getStore().contacts;
    if (opts?.activeOnly) {
      rows = rows.filter((c) => c.isActive);
    }
    return structuredClone(rows);
  }

  async createContact(data: ContactInput): Promise<ContactRecord> {
    const store = getStore();
    if (data.isPrimary && data.isActive !== false) {
      for (const c of store.contacts) {
        if (c.department === data.department && c.isPrimary) {
          c.isPrimary = false;
        }
      }
    }
    const rec: ContactRecord = {
      id: crypto.randomUUID(),
      department: data.department,
      contactName: data.contactName,
      designation: data.designation ?? null,
      email: data.email ?? null,
      whatsappE164: data.whatsappE164 ?? null,
      prefersEmail: data.prefersEmail ?? true,
      prefersWhatsapp: data.prefersWhatsapp ?? true,
      isPrimary: data.isPrimary ?? false,
      isActive: data.isActive ?? true,
      updatedAt: new Date().toISOString(),
    };
    store.contacts.push(rec);
    return structuredClone(rec);
  }

  async updateContact(
    id: string,
    patch: Partial<ContactInput>,
  ): Promise<ContactRecord> {
    const store = getStore();
    const idx = store.contacts.findIndex((c) => c.id === id);
    if (idx === -1) {
      throw new AppError('NOT_FOUND', `Contact ${id} not found`);
    }
    const existing = store.contacts[idx];
    const nextDept = patch.department ?? existing.department;
    const nextEmail = patch.email !== undefined ? patch.email : existing.email;
    const nextWa =
      patch.whatsappE164 !== undefined
        ? patch.whatsappE164
        : existing.whatsappE164;
    let nextPrefEmail = patch.prefersEmail ?? existing.prefersEmail;
    let nextPrefWa = patch.prefersWhatsapp ?? existing.prefersWhatsapp;
    if (patch.email === null && patch.prefersEmail === undefined) {
      nextPrefEmail = false;
    }
    if (patch.whatsappE164 === null && patch.prefersWhatsapp === undefined) {
      nextPrefWa = false;
    }
    const nextActive = patch.isActive ?? existing.isActive;
    const nextPrimary = patch.isPrimary ?? existing.isPrimary;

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
      for (const c of store.contacts) {
        if (c.id !== id && c.department === nextDept && c.isPrimary) {
          c.isPrimary = false;
        }
      }
    }

    const updated: ContactRecord = {
      ...existing,
      department: nextDept,
      contactName: patch.contactName ?? existing.contactName,
      designation:
        patch.designation !== undefined
          ? (patch.designation ?? null)
          : existing.designation,
      email: nextEmail ?? null,
      whatsappE164: nextWa ?? null,
      prefersEmail: nextPrefEmail,
      prefersWhatsapp: nextPrefWa,
      isPrimary: nextPrimary,
      isActive: nextActive,
      updatedAt: new Date().toISOString(),
    };
    store.contacts[idx] = updated;
    return structuredClone(updated);
  }

  async deleteContact(id: string): Promise<void> {
    const store = getStore();
    const idx = store.contacts.findIndex((c) => c.id === id);
    if (idx === -1) {
      throw new AppError('NOT_FOUND', `Contact ${id} not found`);
    }
    store.contacts.splice(idx, 1);
  }

  async listChecklist(): Promise<ChecklistItem[]> {
    return structuredClone(
      getStore()
        .checklist.filter((c) => c.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    );
  }

  async appendLog(
    entry: Omit<AuditLogRecord, 'id' | 'createdAt'>,
  ): Promise<AuditLogRecord> {
    const store = getStore();
    if (
      entry.idempotencyKey &&
      store.logs.some((l) => l.idempotencyKey === entry.idempotencyKey)
    ) {
      throw new AppError(
        'DUPLICATE',
        `Duplicate idempotency key: ${entry.idempotencyKey}`,
      );
    }
    const rec: AuditLogRecord = {
      ...structuredClone(entry),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    store.logs.push(rec);
    return structuredClone(rec);
  }

  async findLogByIdempotencyKey(key: string): Promise<AuditLogRecord | null> {
    const found = getStore().logs.find((l) => l.idempotencyKey === key);
    return found ? structuredClone(found) : null;
  }

  async listLogs(styleId: string): Promise<AuditLogRecord[]> {
    return structuredClone(
      getStore()
        .logs.filter((l) => l.styleId === styleId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 500),
    );
  }

  async countDispatchesSince(iso: string): Promise<number> {
    return getStore().logs.filter(
      (l) =>
        l.eventType === 'dispatch_attempt' &&
        (l.status === 'sent' || l.status === 'simulated') &&
        l.createdAt >= iso,
    ).length;
  }

  async createSignedUploadUrl(): Promise<null> {
    return null;
  }

  async createSignedUrl(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
  ): Promise<string | null> {
    if (bucket !== 'techpacks') return null;
    const entry = getStore().files.get(`${bucket}:${path}`);
    if (!entry?.styleId) return null;
    return `/api/styles/${entry.styleId}/techpack-file`;
  }

  async uploadFile(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
    data: Uint8Array,
    contentType: string,
    meta?: { styleId?: string },
  ): Promise<string | null> {
    const files = getStore().files;
    const key = `${bucket}:${path}`;
    if (!files.has(key) && files.size >= MAX_MEMORY_FILES) {
      const oldestKey = files.keys().next().value;
      if (oldestKey) files.delete(oldestKey);
    }
    files.set(key, {
      bytes: new Uint8Array(data),
      contentType,
      styleId: meta?.styleId,
    });
    return path;
  }

  async downloadFile(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
  ): Promise<Uint8Array | null> {
    const entry = getStore().files.get(`${bucket}:${path}`);
    return entry ? new Uint8Array(entry.bytes) : null;
  }

  async deleteFile(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
  ): Promise<void> {
    getStore().files.delete(`${bucket}:${path}`);
  }

  bindFileToStyle(path: string, styleId: string): void {
    const entry = getStore().files.get(`techpacks:${path}`);
    if (entry) {
      entry.styleId = styleId;
    }
  }

  getFileForStyle(styleId: string): { bytes: Uint8Array; contentType: string } | null {
    const store = getStore();
    const style = store.styles.get(styleId);
    if (!style?.techpackPath) return null;
    const entry = store.files.get(`techpacks:${style.techpackPath}`);
    if (!entry) return null;
    return { bytes: new Uint8Array(entry.bytes), contentType: entry.contentType };
  }
}
