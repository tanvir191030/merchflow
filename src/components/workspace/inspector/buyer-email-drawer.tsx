'use client';

import * as React from 'react';
import { ArrowRight, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useCapabilities } from '@/components/providers/capabilities-provider';
import { CopyButton } from '@/components/shared/copy-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ApiClientError, apiFetchWithNotice } from '@/lib/api-client';
import type { BuyerEmailResponse } from '@/types/api';
import type { BuyerEmailDraft, ContactRecord } from '@/types/db';

export function BuyerEmailDrawer({
  open,
  onOpenChange,
  styleId,
  buyerEmail,
  buyerContact,
  onSaveDraft,
  onResetTemplate,
  onGoToDispatch,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  styleId: string;
  buyerEmail: BuyerEmailDraft;
  buyerContact?: ContactRecord;
  onSaveDraft: (draft: BuyerEmailDraft) => void;
  onResetTemplate: () => void;
  onGoToDispatch: () => void;
}) {
  const capabilities = useCapabilities();
  const [subject, setSubject] = React.useState(buyerEmail.subject);
  const [bodyText, setBodyText] = React.useState(buyerEmail.bodyText);
  const [polishing, setPolishing] = React.useState(false);

  React.useEffect(() => {
    setSubject(buyerEmail.subject);
    setBodyText(buyerEmail.bodyText);
  }, [buyerEmail.subject, buyerEmail.bodyText]);

  const handlePolish = async () => {
    if (polishing || !capabilities.gemini) return;
    setPolishing(true);
    try {
      const { data, notice } = await apiFetchWithNotice<BuyerEmailResponse>(
        `/api/styles/${styleId}/buyer-email`,
        {
          method: 'POST',
          body: JSON.stringify({ polish: true }),
        },
      );
      setSubject(data.subject);
      setBodyText(data.bodyText);
      onSaveDraft({
        subject: data.subject,
        bodyText: data.bodyText,
        edited: data.polished,
      });
      if (notice) toast.warning(notice);
      else if (data.polished) toast.success('Email tone polished with MerchFlow AI');
      else toast.info('Retained deterministic template to preserve all numbered questions');
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Unable to polish email',
      );
    } finally {
      setPolishing(false);
    }
  };

  const handleSave = () => {
    onSaveDraft({ subject, bodyText, edited: true });
    toast.success('Buyer clarification draft saved');
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[540px] p-0 flex flex-col">
        <SheetHeader className="border-b border-[#E2E8F0] p-5">
          <SheetTitle>Buyer Clarification Email</SheetTitle>
          <SheetDescription>
            Zero internal costs or FOB figures included. Ready to copy or dispatch from Tab 3.
          </SheetDescription>
          {buyerContact && (
            <div className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#334155]">
              <span className="font-medium text-[#0F172A]">
                {buyerContact.contactName}
              </span>
              {buyerContact.email && (
                <span className="font-mono text-[11px] text-[#64748B]">
                  · {buyerContact.email}
                </span>
              )}
            </div>
          )}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton
              text={`Subject: ${subject}\n\n${bodyText}`}
              label="Copy Email"
              copiedLabel="Copied ✓"
              successToast="Buyer clarification email copied"
            />

            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!capabilities.gemini || polishing}
                    onClick={handlePolish}
                  >
                    {polishing ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5 text-[#4F46E5]" />
                    )}
                    Polish Tone with AI
                  </Button>
                </span>
              </TooltipTrigger>
              {!capabilities.gemini && (
                <TooltipContent>
                  Configure AI Vision key in .env.local to enable tone polishing
                </TooltipContent>
              )}
            </Tooltip>

            {buyerEmail.edited && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  onResetTemplate();
                  toast.info('Reset to deterministic auto template');
                }}
              >
                <RotateCcw className="size-3.5" />
                Reset to Auto Template
              </Button>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="buyer-email-subject">Subject</Label>
            <Input
              id="buyer-email-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="buyer-email-body">Email Body</Label>
            <Textarea
              id="buyer-email-body"
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="min-h-[340px] font-sans text-[13.5px] leading-relaxed"
            />
          </div>
        </div>

        <SheetFooter className="border-t border-[#E2E8F0] p-4 sm:flex-row sm:justify-between">
          <Button type="button" variant="outline" onClick={handleSave}>
            Save Draft
          </Button>
          <Button
            type="button"
            onClick={() => {
              onSaveDraft({ subject, bodyText, edited: true });
              onOpenChange(false);
              onGoToDispatch();
            }}
          >
            Go to Dispatch Card
            <ArrowRight className="size-4" />
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
