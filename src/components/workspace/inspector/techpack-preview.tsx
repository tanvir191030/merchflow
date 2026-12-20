'use client';

import * as React from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { MissingField } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';
import { DigitalSpecSheet } from './digital-spec-sheet';

export function TechpackPreview({
  techpackUrl,
  fileName,
  techPack,
  effectiveTechPack,
  missingFields,
  activePage,
  onPageChange,
}: {
  techpackUrl: string | null;
  fileName: string | null;
  techPack: ExtractedTechPack;
  effectiveTechPack: ExtractedTechPack;
  missingFields: MissingField[];
  activePage: number;
  onPageChange: (page: number) => void;
}) {
  const [pageInput, setPageInput] = React.useState(String(activePage));

  React.useEffect(() => {
    setPageInput(String(activePage));
  }, [activePage]);

  const commitPage = () => {
    const num = Number(pageInput);
    if (Number.isFinite(num) && num >= 1) {
      onPageChange(Math.round(num));
    } else {
      setPageInput(String(activePage));
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {/* Preview Toolbar */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-3">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="size-3.5 shrink-0 text-[#4F46E5]" />
          <span className="truncate font-mono text-xs font-medium text-[#0F172A]">
            {fileName ?? 'Digital_TechPack_Spec.pdf'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {techpackUrl ? (
            <>
              <span className="text-[11px] text-[#64748B]">Page</span>
              <Input
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={commitPage}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitPage();
                }}
                aria-label="Jump to PDF page"
                className="h-6 w-12 px-1.5 text-center font-mono text-xs"
              />
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-[11px] text-[#4F46E5]"
              >
                <a href={techpackUrl} target="_blank" rel="noreferrer">
                  Open
                  <ExternalLink className="size-3" />
                </a>
              </Button>
            </>
          ) : (
            <span className="rounded bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#4F46E5]">
              DIGITAL SPEC
            </span>
          )}
        </div>
      </div>

      {/* Viewer Surface */}
      {techpackUrl ? (
        <iframe
          key={activePage}
          src={`${techpackUrl}#page=${activePage}&view=FitH`}
          title="Tech Pack PDF Preview"
          className="w-full flex-1 bg-[#F1F5F9]"
        />
      ) : (
        <div className="min-h-0 flex-1 overflow-hidden">
          <DigitalSpecSheet
            techPack={techPack}
            effectiveTechPack={effectiveTechPack}
            missingFields={missingFields}
            activePage={activePage}
          />
        </div>
      )}
    </div>
  );
}
