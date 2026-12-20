import Link from 'next/link';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
          <FileQuestion className="size-5 stroke-[1.75]" />
        </div>
        <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#64748B]">
          Error 404
        </p>
        <h1 className="mt-1 text-lg font-semibold text-[#0F172A]">
          Page not found
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[#64748B]">
          The style order, rate card, or workspace route you requested does not exist or may have been removed.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <Button asChild>
            <Link href="/dashboard">
              <ArrowLeft className="size-4" />
              Return to Cockpit
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Landing Page</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
