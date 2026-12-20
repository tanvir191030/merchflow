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

export interface Repo {
  readonly kind: 'supabase' | 'memory';

  // styles
  listStyles(opts?: {
    limit?: number;
    status?: StyleStatus;
    search?: string;
  }): Promise<StyleListItem[]>;
  getStyle(id: string): Promise<StyleRecord | null>;
  createStyle(
    data: Omit<StyleRecord, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<StyleRecord>;
  updateStyle(
    id: string,
    patch: Partial<Omit<StyleRecord, 'id' | 'createdAt'>>,
    expectedUpdatedAt?: string,
  ): Promise<StyleRecord>;
  deleteStyle(id: string): Promise<void>;

  // reference data
  listRates(opts?: { activeOnly?: boolean }): Promise<RateCardRecord[]>;
  createRate(data: RateCardInput): Promise<RateCardRecord>;
  updateRate(id: string, patch: Partial<RateCardInput>): Promise<RateCardRecord>;
  deleteRate(id: string): Promise<RateCardRecord>;

  listContacts(opts?: { activeOnly?: boolean }): Promise<ContactRecord[]>;
  createContact(data: ContactInput): Promise<ContactRecord>;
  updateContact(id: string, patch: Partial<ContactInput>): Promise<ContactRecord>;
  deleteContact(id: string): Promise<void>;

  listChecklist(): Promise<ChecklistItem[]>;

  // audit logs
  appendLog(entry: Omit<AuditLogRecord, 'id' | 'createdAt'>): Promise<AuditLogRecord>;
  findLogByIdempotencyKey(key: string): Promise<AuditLogRecord | null>;
  listLogs(styleId: string): Promise<AuditLogRecord[]>;
  countDispatchesSince(iso: string): Promise<number>;

  // files
  createSignedUploadUrl(
    bucket: 'techpacks',
    path: string,
  ): Promise<{ path: string; token: string; signedUrl: string } | null>;
  createSignedUrl(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
    expiresInSec: number,
  ): Promise<string | null>;
  uploadFile(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
    data: Uint8Array,
    contentType: string,
    meta?: { styleId?: string },
  ): Promise<string | null>;
  downloadFile(
    bucket: 'techpacks' | 'costing-sheets',
    path: string,
  ): Promise<Uint8Array | null>;
  deleteFile(bucket: 'techpacks' | 'costing-sheets', path: string): Promise<void>;
  bindFileToStyle?(path: string, styleId: string): void;
  getFileForStyle?(styleId: string): { bytes: Uint8Array; contentType: string } | null;
}
