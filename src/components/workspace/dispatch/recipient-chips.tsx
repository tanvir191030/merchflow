'use client';

import * as React from 'react';
import { Mail, MessageCircle, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import type { DepartmentRecipients } from '@/types/department';

function formatPhone(digits: string): string {
  if (digits.startsWith('880') && digits.length >= 13) {
    return `+${digits.slice(0, 3)} ${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export function RecipientChips({
  recipients,
  onChange,
}: {
  recipients: DepartmentRecipients;
  onChange: (next: DepartmentRecipients) => void;
}) {
  const [addingKind, setAddingKind] = React.useState<'email' | 'whatsapp' | null>(
    null,
  );
  const [draft, setDraft] = React.useState('');

  const handleAdd = () => {
    const val = draft.trim();
    if (!val || !addingKind) {
      setAddingKind(null);
      return;
    }

    if (addingKind === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        toast.error('Please enter a valid email address');
        return;
      }
      if (!recipients.email.includes(val)) {
        onChange({ ...recipients, email: [...recipients.email, val] });
      }
    } else {
      const digits = val.replace(/\D/g, '');
      if (!/^[1-9]\d{7,14}$/.test(digits)) {
        toast.error('Enter a valid E.164 WhatsApp number (8–15 digits, e.g. +880 1711-000001)');
        return;
      }
      if (!recipients.whatsapp.includes(digits)) {
        onChange({ ...recipients, whatsapp: [...recipients.whatsapp, digits] });
      }
    }

    setDraft('');
    setAddingKind(null);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {recipients.email.map((email) => (
        <span
          key={`e-${email}`}
          className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono text-[11px] text-[#334155]"
        >
          <Mail className="size-3 text-[#4F46E5]" />
          <span className="max-w-[190px] truncate">{email}</span>
          <button
            type="button"
            aria-label={`Remove ${email}`}
            onClick={() =>
              onChange({
                ...recipients,
                email: recipients.email.filter((e) => e !== email),
              })
            }
            className="text-[#94A3B8] hover:text-[#E11D48] cursor-pointer"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}

      {recipients.whatsapp.map((wa) => (
        <span
          key={`w-${wa}`}
          className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono text-[11px] text-[#334155]"
        >
          <MessageCircle className="size-3 text-[#059669]" />
          <span>{formatPhone(wa)}</span>
          <button
            type="button"
            aria-label={`Remove ${wa}`}
            onClick={() =>
              onChange({
                ...recipients,
                whatsapp: recipients.whatsapp.filter((w) => w !== wa),
              })
            }
            className="text-[#94A3B8] hover:text-[#E11D48] cursor-pointer"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}

      {addingKind ? (
        <div className="inline-flex items-center gap-1">
          <Input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={handleAdd}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd();
              if (e.key === 'Escape') {
                setDraft('');
                setAddingKind(null);
              }
            }}
            placeholder={
              addingKind === 'email' ? 'name@factory.com' : '+880 1711-000001'
            }
            className="h-6 w-40 px-2 font-mono text-[11px]"
          />
        </div>
      ) : (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAddingKind('email')}
            className="inline-flex items-center gap-0.5 rounded-md border border-dashed border-[#CBD5E1] px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] hover:border-[#4F46E5] hover:text-[#4F46E5] cursor-pointer"
          >
            <Plus className="size-3" />
            Email
          </button>
          <button
            type="button"
            onClick={() => setAddingKind('whatsapp')}
            className="inline-flex items-center gap-0.5 rounded-md border border-dashed border-[#CBD5E1] px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] hover:border-[#059669] hover:text-[#059669] cursor-pointer"
          >
            <Plus className="size-3" />
            WA
          </button>
        </div>
      )}
    </div>
  );
}
