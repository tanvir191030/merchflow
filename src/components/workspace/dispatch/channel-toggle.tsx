'use client';

import { Mail, MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ChannelToggle({
  channels,
  hasEmail,
  hasWhatsapp,
  onChange,
}: {
  channels: { email: boolean; whatsapp: boolean };
  hasEmail: boolean;
  hasWhatsapp: boolean;
  onChange: (next: { email: boolean; whatsapp: boolean }) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={!hasEmail && !channels.email}
        onClick={() => onChange({ ...channels, email: !channels.email })}
        className={cn(
          'inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
          channels.email
            ? 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]'
            : 'border-[#E2E8F0] bg-white text-[#64748B]',
        )}
      >
        <Mail className="size-3" />
        Email ({channels.email ? 'ON' : 'OFF'})
      </button>

      <button
        type="button"
        disabled={!hasWhatsapp && !channels.whatsapp}
        onClick={() => onChange({ ...channels, whatsapp: !channels.whatsapp })}
        className={cn(
          'inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
          channels.whatsapp
            ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
            : 'border-[#E2E8F0] bg-white text-[#64748B]',
        )}
      >
        <MessageCircle className="size-3" />
        WhatsApp ({channels.whatsapp ? 'ON' : 'OFF'})
      </button>
    </div>
  );
}
