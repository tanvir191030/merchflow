'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FileUp, ScanLine, ShieldCheck } from 'lucide-react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { toast } from 'sonner';
import { ApiClientError, apiFetchWithNotice } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import {
  MAX_PDF_BYTES,
  type ParseResponse,
  type UploadSignResponse,
} from '@/types/api';
import { PipelineStepper, type PipelineStepIndex } from './pipeline-stepper';

const ERROR_COPY: Record<string, string> = {
  INVALID_FILE:
    'Invalid file — please upload a standard PDF document (%PDF header required).',
  PAYLOAD_TOO_LARGE:
    'PDF exceeds the 25 MB limit — compress images in the tech pack and retry.',
  RATE_LIMITED:
    "AI Vision quota reached — wait ~60 seconds or use 'Try Demo Knit Tech Pack'.",
  EXTRACTION_INVALID:
    'Extraction returned incomplete JSON — please try another tech pack or use the Demo Polo.',
};

export function UploadDropzone() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const previewTimersRef = React.useRef<ReturnType<typeof setTimeout>[]>([]);

  const [activeStep, setActiveStep] = React.useState<PipelineStepIndex>(0);
  const [elapsedSec, setElapsedSec] = React.useState(0);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [isPreview, setIsPreview] = React.useState(false);

  const isProcessing = activeStep > 0;

  const clearPreviewTimers = React.useCallback(() => {
    for (const id of previewTimersRef.current) clearTimeout(id);
    previewTimersRef.current = [];
  }, []);

  const stopPreview = React.useCallback(() => {
    clearPreviewTimers();
    setIsPreview(false);
    setActiveStep(0);
    setFileName(null);
  }, [clearPreviewTimers]);

  const triggerScanPreview = React.useCallback(() => {
    clearPreviewTimers();
    setIsPreview(true);
    setFileName('Nordwind_AW26_NW-PL-2611_TechPack.pdf');
    setElapsedSec(0);
    setActiveStep(1);
    previewTimersRef.current.push(
      setTimeout(() => setActiveStep(2), 1400),
      setTimeout(() => setActiveStep(3), 4600),
      setTimeout(() => setActiveStep(4), 6800),
      setTimeout(() => {
        setIsPreview(false);
        setActiveStep(0);
        setFileName(null);
      }, 8400),
    );
  }, [clearPreviewTimers]);

  React.useEffect(() => {
    return () => clearPreviewTimers();
  }, [clearPreviewTimers]);

  React.useEffect(() => {
    if (searchParams.get('upload') === '1' && containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      containerRef.current.focus({ preventScroll: true });
    }
  }, [searchParams]);

  React.useEffect(() => {
    if (!isProcessing) {
      setElapsedSec(0);
      return;
    }
    const id = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isProcessing]);

  const handleFile = React.useCallback(
    async (file: File) => {
      clearPreviewTimers();
      setIsPreview(false);
      setFileName(file.name);
      setActiveStep(1);
      setElapsedSec(0);

      try {
        const { data: sign } = await apiFetchWithNotice<UploadSignResponse>(
          '/api/upload/sign',
          {
            method: 'POST',
            body: JSON.stringify({
              fileName: file.name,
              sizeBytes: file.size,
              contentType: 'application/pdf',
            }),
          },
        );

        let parseResult: { data: ParseResponse; notice?: string };

        if (sign.mode === 'supabase') {
          const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
          const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
          if (!url || !anon) {
            throw new Error(
              'Missing public Supabase configuration for direct upload',
            );
          }
          const { createClient } = await import('@supabase/supabase-js');
          const browserClient = createClient(url, anon, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { error: uploadErr } = await browserClient.storage
            .from('techpacks')
            .uploadToSignedUrl(sign.path, sign.token, file, {
              contentType: 'application/pdf',
            });
          if (uploadErr) {
            throw new Error(`Storage upload failed: ${uploadErr.message}`);
          }

          setActiveStep(2);
          parseResult = await apiFetchWithNotice<ParseResponse>('/api/parse', {
            method: 'POST',
            body: JSON.stringify({
              storagePath: sign.path,
              fileName: file.name,
            }),
          });
        } else {
          setActiveStep(2);
          const form = new FormData();
          form.append('file', file);
          parseResult = await apiFetchWithNotice<ParseResponse>('/api/parse', {
            method: 'POST',
            body: form,
          });
        }

        setActiveStep(3);
        if (parseResult.notice) {
          toast.warning(parseResult.notice);
        } else {
          toast.success(
            `Tech pack parsed — ${parseResult.data.gapSummary.critical} critical, ${parseResult.data.gapSummary.warning} warning gaps detected`,
          );
        }

        await new Promise((r) => setTimeout(r, 420));
        setActiveStep(4);
        await new Promise((r) => setTimeout(r, 280));

        router.push(`/styles/${parseResult.data.styleId}`);
        router.refresh();
      } catch (err) {
        setActiveStep(0);
        setFileName(null);
        if (err instanceof ApiClientError) {
          toast.error(ERROR_COPY[err.code] ?? err.message);
        } else if (err instanceof Error) {
          toast.error(err.message);
        } else {
          toast.error('Failed to process tech pack PDF.');
        }
      }
    },
    [clearPreviewTimers, router],
  );

  const onDrop = React.useCallback(
    (acceptedFiles: File[], rejections: FileRejection[]) => {
      if (rejections.length > 0) {
        toast.error('Only PDF files up to 25 MB are accepted');
        return;
      }
      const file = acceptedFiles[0];
      if (file) {
        void handleFile(file);
      }
    },
    [handleFile],
  );

  const { getRootProps, getInputProps, isDragAccept, isDragReject, isDragActive } =
    useDropzone({
      onDrop,
      accept: { 'application/pdf': ['.pdf'] },
      maxSize: MAX_PDF_BYTES,
      multiple: false,
      disabled: isProcessing,
    });

  return (
    <div
      id="upload-dropzone"
      ref={containerRef}
      tabIndex={-1}
      className="mf-card-interactive relative flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/25 dark:border-white/[0.08] dark:bg-[#0C101A]/95 dark:backdrop-blur-md"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
            Upload Buyer Tech Pack (PDF)
          </p>
          <h2 className="mt-0.5 text-sm font-semibold text-[#0F172A]">
            Extract specs, detect missing info &amp; compute deterministic FOB
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {!isProcessing && (
            <button
              type="button"
              onClick={triggerScanPreview}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 py-1 font-mono text-[10.5px] font-medium text-muted-foreground transition-colors hover:border-[#4F46E5]/45 hover:text-[#4F46E5] dark:hover:text-[#A5B4FC] cursor-pointer"
            >
              <ScanLine className="size-3" />
              Preview Scan
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono text-[11px] text-[#64748B]">
            <ShieldCheck className="size-3.5 text-[#059669] dark:text-[#10B981]" />
            Zero AI Math
          </span>
        </div>
      </div>

      {isProcessing ? (
        <div className="py-1">
          <PipelineStepper
            activeStep={activeStep}
            elapsedSec={elapsedSec}
            fileName={fileName}
            isPreview={isPreview}
            onStopPreview={stopPreview}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div
            {...getRootProps()}
            className={cn(
              'group relative flex flex-col items-center justify-center overflow-hidden rounded-xl p-7 text-center transition-all duration-200 cursor-pointer',
              isDragActive && 'mf-stitch-active',
              isDragReject
                ? 'bg-[#FFF1F2]/70 shadow-[0_0_24px_-6px_rgba(225,29,72,0.35)]'
                : isDragAccept
                  ? 'scale-[1.006] bg-[#EEF2FF]/70 shadow-[0_0_28px_-6px_rgba(79,70,229,0.4)] dark:shadow-[0_0_32px_-6px_rgba(99,102,241,0.45)]'
                  : 'mf-hatch-subtle bg-[#F8FAFC]/70 hover:bg-[#EEF2FF]/35 dark:bg-[#080C17]/75 dark:hover:bg-[#6366F1]/[0.09]',
            )}
          >
            {/* Animated Sewing-Stitch Dashed SVG Border */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <rect
                x="1.5"
                y="1.5"
                width="calc(100% - 3px)"
                height="calc(100% - 3px)"
                rx="11"
                ry="11"
                fill="none"
                strokeWidth="1.75"
                className={cn(
                  'mf-stitch-rect',
                  isDragReject
                    ? 'stroke-[#E11D48] dark:stroke-[#F43F5E]'
                    : isDragAccept
                      ? 'stroke-[#4F46E5] dark:stroke-[#818CF8]'
                      : 'stroke-[#CBD5E1] group-hover:stroke-[#4F46E5] dark:stroke-white/18 dark:group-hover:stroke-[#818CF8]',
                )}
              />
            </svg>

            <input {...getInputProps()} aria-label="Upload buyer tech pack PDF" />
            <div className="relative z-10 flex size-12 items-center justify-center rounded-xl border border-[#4F46E5]/25 bg-[#EEF2FF] text-[#4F46E5] transition-all duration-200 group-hover:scale-105 group-hover:shadow-[0_0_24px_rgba(79,70,229,0.32)] dark:border-[#6366F1]/35 dark:bg-[#6366F1]/18 dark:text-[#A5B4FC]">
              <FileUp className="size-5 stroke-[1.75]" />
            </div>
            <p className="relative z-10 mt-3 text-sm font-semibold text-[#0F172A]">
              Drop a buyer Tech Pack PDF here, or click to browse
            </p>
            <p className="relative z-10 mt-1 max-w-md text-xs leading-5 text-[#64748B]">
              Triggers optical garment scan + neural tech-pack extraction · Supports 15–30 page apparel PDFs up to 25 MB
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#64748B]">
            <span className="font-mono">① PDF Laser Scan</span>
            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-white/15">──</span>
            <span className="font-mono">② Neural Spec Parse</span>
            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-white/15">──</span>
            <span className="font-mono">③ 12-Rule Gap &amp; FOB</span>
            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-white/15">──</span>
            <span className="font-mono">④ 6-Dept Dispatch</span>
          </div>
        </div>
      )}
    </div>
  );
}
