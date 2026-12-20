'use client';

import { useEffect } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[MerchFlow GlobalError]', error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12 font-sans text-[#0F172A] antialiased">
        <div className="w-full max-w-md rounded-xl border border-[#FECDD3] bg-white p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#E11D48]">
            <AlertTriangle className="size-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-[#0F172A]">
            Unexpected Application Error
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#64748B]">
            {error.message || 'An unexpected error occurred while rendering this workspace.'}
          </p>
          {error.digest && (
            <p className="mt-2 font-mono text-xs text-[#94A3B8]">
              Digest: {error.digest}
            </p>
          )}
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#4338CA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/25"
            >
              <RotateCcw className="size-4" />
              Try Again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
