'use client';

import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface EditableCellProps {
  value: string | number | null;
  type?: 'text' | 'number';
  displayValue?: string;
  placeholder?: string;
  align?: 'left' | 'right';
  mono?: boolean;
  ariaLabel: string;
  onCommit: (nextValue: string) => Promise<boolean>;
  className?: string;
}

export function EditableCell({
  value,
  type = 'text',
  displayValue,
  placeholder = '—',
  align = 'left',
  mono = false,
  ariaLabel,
  onCommit,
  className,
}: EditableCellProps) {
  const stringVal = value === null || value === undefined ? '' : String(value);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(stringVal);
  const [saving, setSaving] = React.useState(false);
  const [flashed, setFlashed] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (!editing) {
      setDraft(stringVal);
    }
  }, [stringVal, editing]);

  React.useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = async () => {
    if (!editing || saving) return;
    setEditing(false);

    if (draft.trim() === stringVal.trim()) {
      setDraft(stringVal);
      return;
    }

    setSaving(true);
    const ok = await onCommit(draft);
    setSaving(false);

    if (ok) {
      setFlashed(true);
      setTimeout(() => setFlashed(false), 650);
    } else {
      setDraft(stringVal);
    }
  };

  const cancel = () => {
    setDraft(stringVal);
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type={type === 'number' ? 'number' : 'text'}
        step={type === 'number' ? '0.0001' : undefined}
        value={draft}
        aria-label={ariaLabel}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            void commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
          }
        }}
        className={cn(
          'h-8 w-full rounded-md border border-[#4F46E5] bg-white px-2 text-xs text-[#0F172A] ring-2 ring-[#4F46E5]/20 outline-none',
          align === 'right' && 'text-right',
          (mono || type === 'number') && 'font-mono tabular-nums',
          className,
        )}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          setEditing(true);
        }
      }}
      aria-label={`Edit ${ariaLabel}`}
      className={cn(
        'group flex min-h-8 w-full items-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-xs transition-colors hover:border-[#E2E8F0] hover:bg-[#F8FAFC] focus-visible:border-[#4F46E5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/20 cursor-text',
        align === 'right' ? 'justify-end text-right' : 'justify-start text-left',
        (mono || type === 'number') && 'font-mono tabular-nums',
        flashed && 'bg-[#ECFDF5] border-[#A7F3D0]',
        className,
      )}
    >
      <span
        className={cn(
          'truncate',
          stringVal ? 'text-[#0F172A]' : 'text-[#94A3B8]',
        )}
      >
        {displayValue ?? (stringVal || placeholder)}
      </span>
      {flashed && <Check className="size-3 shrink-0 text-[#059669]" />}
    </button>
  );
}
