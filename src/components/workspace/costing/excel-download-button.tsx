'use client';

import * as React from 'react';
import { FileSpreadsheet, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

export function ExcelDownloadButton({
  styleId,
  styleNo,
  disabled,
  onDownloaded,
}: {
  styleId: string;
  styleNo: string;
  disabled?: boolean;
  onDownloaded?: () => void;
}) {
  const [downloading, setDownloading] = React.useState(false);

  const handleDownload = async () => {
    if (downloading || disabled) return;
    setDownloading(true);
    try {
      const res = await fetch(`/api/styles/${styleId}/costing-sheet`);
      if (!res.ok) {
        const errBody = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(
          errBody?.error?.message ?? 'Failed to generate Excel FOB sheet',
        );
      }
      const blob = await res.blob();
      const cd = res.headers.get('content-disposition') ?? '';
      const nameMatch = /filename="([^"]+)"/.exec(cd);
      const fileName = nameMatch?.[1] ?? `MerchFlow_${styleNo}_FOB.xlsx`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast.success(`Downloaded ${fileName} (6 worksheets)`);
      onDownloaded?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Excel export failed',
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      type="button"
      size="sm"
      disabled={disabled || downloading}
      onClick={handleDownload}
      className="h-8 rounded-lg bg-[#0F172A] px-3 text-xs font-medium text-white hover:bg-[#1E293B] dark:bg-[#F8FAFC] dark:text-[#0F172A] dark:hover:bg-[#E2E8F0]"
    >
      {downloading ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <FileSpreadsheet className="size-3.5" />
      )}
      {downloading ? 'Exporting…' : 'Download FOB Sheet (.xlsx)'}
    </Button>
  );
}
