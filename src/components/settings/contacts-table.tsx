'use client';

import * as React from 'react';
import { Plus, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { DEPARTMENTS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { Department } from '@/types/common';
import type { ContactRecord } from '@/types/db';
import { EditableCell } from './editable-cell';

function formatPhone(digits: string | null): string {
  if (!digits) return '';
  if (digits.startsWith('880') && digits.length >= 13) {
    return `+${digits.slice(0, 3)} ${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export function ContactsTable({
  initialContacts,
}: {
  initialContacts: ContactRecord[];
}) {
  const [contacts, setContacts] =
    React.useState<ContactRecord[]>(initialContacts);
  const [deptFilter, setDeptFilter] = React.useState<'all' | Department>('all');
  const [addOpen, setAddOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<ContactRecord | null>(
    null,
  );
  const [submitting, setSubmitting] = React.useState(false);

  // Add Contact form state
  const [department, setDepartment] =
    React.useState<Department>('knitting_dyeing');
  const [contactName, setContactName] = React.useState('');
  const [designation, setDesignation] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [whatsapp, setWhatsapp] = React.useState('');
  const [prefersEmail, setPrefersEmail] = React.useState(true);
  const [prefersWhatsapp, setPrefersWhatsapp] = React.useState(true);
  const [isPrimary, setIsPrimary] = React.useState(false);

  const filtered = React.useMemo(
    () =>
      deptFilter === 'all'
        ? contacts
        : contacts.filter((c) => c.department === deptFilter),
    [contacts, deptFilter],
  );

  const patchContact = async (
    id: string,
    patch: Record<string, unknown>,
  ): Promise<boolean> => {
    try {
      const updated = await apiFetch<ContactRecord>(`/api/contacts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setContacts((prev) =>
        prev.map((c) => {
          if (c.id === id) return updated;
          if (
            patch.isPrimary === true &&
            c.department === updated.department &&
            c.isPrimary
          ) {
            return { ...c, isPrimary: false };
          }
          return c;
        }),
      );
      return true;
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to update contact',
      );
      return false;
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanEmail = email.trim() || null;
    const cleanWa = whatsapp.replace(/\D/g, '') || null;

    if (prefersEmail && !cleanEmail) {
      toast.error('Email address is required when Email channel is enabled');
      return;
    }
    if (prefersWhatsapp && !cleanWa) {
      toast.error('WhatsApp number is required when WhatsApp channel is enabled');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiFetch<ContactRecord>('/api/contacts', {
        method: 'POST',
        body: JSON.stringify({
          department,
          contactName: contactName.trim(),
          designation: designation.trim() || null,
          email: cleanEmail,
          whatsappE164: cleanWa,
          prefersEmail,
          prefersWhatsapp,
          isPrimary,
          isActive: true,
        }),
      });
      setContacts((prev) => [
        ...prev.map((c) =>
          isPrimary && c.department === created.department
            ? { ...c, isPrimary: false }
            : c,
        ),
        created,
      ]);
      toast.success(`Added contact ${created.contactName}`);
      setAddOpen(false);
      setContactName('');
      setDesignation('');
      setEmail('');
      setWhatsapp('');
      setIsPrimary(false);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to add contact',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/api/contacts/${deleteTarget.id}`, { method: 'DELETE' });
      setContacts((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast.success(`Deleted contact ${deleteTarget.contactName}`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to delete contact',
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {/* Top Filter & CTA Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDeptFilter('all')}
              className={cn(
                'rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer',
                deptFilter === 'all'
                  ? 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]',
              )}
            >
              All Departments ({contacts.length})
            </button>
            {DEPARTMENTS.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setDeptFilter(d.key)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer',
                  deptFilter === d.key
                    ? 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A]',
                )}
              >
                {d.title}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => setAddOpen(true)}
            className="h-8 bg-[#4F46E5] px-3 text-xs text-white hover:bg-[#4338CA]"
          >
            <Plus className="size-3.5" />
            Add Contact
          </Button>
        </div>

        {/* Inline Editable Table */}
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Department</TableHead>
              <TableHead className="min-w-[170px]">Contact Name</TableHead>
              <TableHead className="min-w-[180px]">Designation</TableHead>
              <TableHead className="min-w-[200px]">Email</TableHead>
              <TableHead className="min-w-[160px]">WhatsApp (E.164)</TableHead>
              <TableHead className="text-center">Email</TableHead>
              <TableHead className="text-center">WA</TableHead>
              <TableHead className="text-center">Primary</TableHead>
              <TableHead className="text-center">Active</TableHead>
              <TableHead className="text-right">Del</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((c) => {
              const deptTitle =
                DEPARTMENTS.find((d) => d.key === c.department)?.short ??
                c.department;
              return (
                <TableRow
                  key={c.id}
                  className={cn('h-10', !c.isActive && 'opacity-55')}
                >
                  <TableCell className="whitespace-nowrap">
                    <span className="rounded-md border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#4F46E5]">
                      {deptTitle}
                    </span>
                  </TableCell>
                  <TableCell className="p-1">
                    <EditableCell
                      value={c.contactName}
                      ariaLabel={`Contact name for ${c.contactName}`}
                      onCommit={(val) =>
                        patchContact(c.id, { contactName: val.trim() })
                      }
                    />
                  </TableCell>
                  <TableCell className="p-1">
                    <EditableCell
                      value={c.designation}
                      placeholder="Add role…"
                      ariaLabel={`Designation for ${c.contactName}`}
                      onCommit={(val) =>
                        patchContact(c.id, { designation: val.trim() || null })
                      }
                    />
                  </TableCell>
                  <TableCell className="p-1">
                    <EditableCell
                      value={c.email}
                      mono
                      placeholder="email@factory.com"
                      ariaLabel={`Email for ${c.contactName}`}
                      onCommit={(val) =>
                        patchContact(c.id, { email: val.trim() || null })
                      }
                    />
                  </TableCell>
                  <TableCell className="p-1">
                    <EditableCell
                      value={formatPhone(c.whatsappE164)}
                      mono
                      placeholder="+880 1711-000001"
                      ariaLabel={`WhatsApp for ${c.contactName}`}
                      onCommit={(val) => {
                        const digits = val.replace(/\D/g, '');
                        if (digits && !/^[1-9]\d{7,14}$/.test(digits)) {
                          toast.error('Enter 8–15 E.164 digits (e.g. +880 1711-000001)');
                          return Promise.resolve(false);
                        }
                        return patchContact(c.id, {
                          whatsappE164: digits || null,
                        });
                      }}
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={c.prefersEmail}
                      aria-label={`Prefer email for ${c.contactName}`}
                      onCheckedChange={(checked) => {
                        if (checked && !c.email) {
                          toast.error('Add an email address before enabling Email');
                          return;
                        }
                        void patchContact(c.id, { prefersEmail: checked });
                      }}
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={c.prefersWhatsapp}
                      aria-label={`Prefer WhatsApp for ${c.contactName}`}
                      onCheckedChange={(checked) => {
                        if (checked && !c.whatsappE164) {
                          toast.error('Add a WhatsApp number before enabling WhatsApp');
                          return;
                        }
                        void patchContact(c.id, { prefersWhatsapp: checked });
                      }}
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <button
                      type="button"
                      aria-label={`Toggle primary contact for ${c.contactName}`}
                      onClick={() =>
                        void patchContact(c.id, { isPrimary: !c.isPrimary })
                      }
                      className="inline-flex size-7 items-center justify-center rounded-md hover:bg-[#F1F5F9] cursor-pointer"
                    >
                      <Star
                        className={cn(
                          'size-4',
                          c.isPrimary
                            ? 'fill-[#D97706] text-[#D97706]'
                            : 'text-[#CBD5E1]',
                        )}
                      />
                    </button>
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={c.isActive}
                      aria-label={`Active status for ${c.contactName}`}
                      onCheckedChange={(checked) =>
                        void patchContact(c.id, { isActive: checked })
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${c.contactName}`}
                      onClick={() => setDeleteTarget(c)}
                      className="size-7 text-[#64748B] hover:bg-[#FFF1F2] hover:text-[#E11D48]"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Add Contact Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Department Contact</DialogTitle>
            <DialogDescription>
              Configure default Email &amp; WhatsApp recipients for style dispatch cards.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddContact} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Department</Label>
              <Select
                value={department}
                onValueChange={(v) => setDepartment(v as Department)}
              >
                <SelectTrigger size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((d) => (
                    <SelectItem key={d.key} value={d.key}>
                      {d.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="contact-name">Contact Name</Label>
                <Input
                  id="contact-name"
                  required
                  placeholder="Engr. Arifur Rahman"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="contact-role">Designation</Label>
                <Input
                  id="contact-role"
                  placeholder="Senior Manager"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="contact-email">Email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  placeholder="dept@factory.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="contact-wa">WhatsApp (E.164)</Label>
                <Input
                  id="contact-wa"
                  placeholder="+880 1711-000009"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <div className="flex items-center gap-2">
                <Switch
                  id="pref-email"
                  checked={prefersEmail}
                  onCheckedChange={setPrefersEmail}
                />
                <Label htmlFor="pref-email">Prefer Email</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="pref-wa"
                  checked={prefersWhatsapp}
                  onCheckedChange={setPrefersWhatsapp}
                />
                <Label htmlFor="pref-wa">Prefer WhatsApp</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="pref-primary"
                  checked={isPrimary}
                  onCheckedChange={setIsPrimary}
                />
                <Label htmlFor="pref-primary">Primary Contact</Label>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving…' : 'Add Contact'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleteTarget?.contactName}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This contact will be removed from future department dispatch cards.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDelete()}
              className="bg-[#E11D48] text-white hover:bg-[#BE123C]"
            >
              Delete Contact
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
