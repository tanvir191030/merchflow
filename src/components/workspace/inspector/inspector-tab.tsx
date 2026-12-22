'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import type { BuyerEmailDraft, ContactRecord, StyleRecord } from '@/types/db';
import type { ExtractedTechPack } from '@/types/techpack';
import { BuyerEmailDrawer } from './buyer-email-drawer';
import { ExtractedBom } from './extracted-bom';
import { GapRadar } from './gap-radar';
import { TechpackPreview } from './techpack-preview';

export function InspectorTab({
  style,
  effectiveTechPack,
  techpackUrl,
  buyerContact,
  onApplyOverride,
  onClearOverride,
  onToggleEmail,
  onSaveBuyerEmail,
  onResetBuyerEmail,
  onGoToDispatch,
}: {
  style: StyleRecord;
  effectiveTechPack: ExtractedTechPack;
  techpackUrl: string | null;
  buyerContact?: ContactRecord;
  onApplyOverride: (fieldKey: string, value: unknown) => void;
  onClearOverride: (fieldKey: string) => void;
  onToggleEmail: (fieldKey: string, included: boolean) => void;
  onSaveBuyerEmail: (draft: BuyerEmailDraft) => void;
  onResetBuyerEmail: () => void;
  onGoToDispatch: () => void;
}) {
  const [activePage, setActivePage] = React.useState(1);
  const [emailOpen, setEmailOpen] = React.useState(false);
  const [mobileView, setMobileView] = React.useState<'inspector' | 'preview'>(
    'inspector',
  );

  const baseSize =
    style.costingParams.baseSize ??
    style.extractedData.measurements.baseSize ??
    'L';

  const buyerEmailDraft: BuyerEmailDraft = style.buyerEmail ?? {
    subject: `Clarification Required – Style ${style.styleNo}`,
    bodyText: '',
    edited: false,
  };

  return (
    <div className="w-full px-4 py-5 lg:px-6">
      {/* Laptop/Tablet/Mobile Segmented Switcher (<1280px) */}
      <div className="mb-4 flex xl:hidden">
        <div className="grid h-9 w-full grid-cols-2 items-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 text-xs font-medium sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => setMobileView('inspector')}
            className={cn(
              'h-full rounded-md px-3 transition-colors cursor-pointer',
              mobileView === 'inspector'
                ? 'bg-white text-[#0F172A] shadow-2xs'
                : 'text-[#64748B]',
            )}
          >
            Inspector &amp; Gaps
          </button>
          <button
            type="button"
            onClick={() => setMobileView('preview')}
            className={cn(
              'h-full rounded-md px-3 transition-colors cursor-pointer',
              mobileView === 'preview'
                ? 'bg-white text-[#0F172A] shadow-2xs'
                : 'text-[#64748B]',
            )}
          >
            Tech Pack Preview
          </button>
        </div>
      </div>

      {/* Desktop 12-Col Split Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-start">
        {/* Left Sticky Tech Pack Preview (5 cols on xl) */}
        <div
          className={cn(
            'xl:col-span-5 xl:sticky xl:top-[184px] h-[540px] xl:h-[calc(100vh-204px)]',
            mobileView === 'preview' ? 'block' : 'hidden xl:block',
          )}
        >
          <TechpackPreview
            techpackUrl={techpackUrl}
            fileName={style.techpackFileName}
            techPack={style.extractedData}
            effectiveTechPack={effectiveTechPack}
            missingFields={style.missingFields}
            activePage={activePage}
            onPageChange={setActivePage}
          />
        </div>

        {/* Right Gap Radar + Extracted BOM (7 cols on xl) */}
        <div
          className={cn(
            'space-y-5 xl:col-span-7',
            mobileView === 'inspector' ? 'block' : 'hidden xl:block',
          )}
        >
          <GapRadar
            missingFields={style.missingFields}
            techPack={style.extractedData}
            onApplyOverride={onApplyOverride}
            onClearOverride={onClearOverride}
            onToggleEmail={onToggleEmail}
            onOpenBuyerEmail={() => setEmailOpen(true)}
          />

          <ExtractedBom
            techPack={style.extractedData}
            effectiveTechPack={effectiveTechPack}
            baseSize={baseSize}
            onJumpToPage={(p) => {
              setActivePage(p);
              if (window.innerWidth < 1280) setMobileView('preview');
            }}
          />
        </div>
      </div>

      <BuyerEmailDrawer
        open={emailOpen}
        onOpenChange={setEmailOpen}
        styleId={style.id}
        buyerEmail={buyerEmailDraft}
        buyerContact={buyerContact}
        onSaveDraft={onSaveBuyerEmail}
        onResetTemplate={onResetBuyerEmail}
        onGoToDispatch={onGoToDispatch}
      />
    </div>
  );
}
