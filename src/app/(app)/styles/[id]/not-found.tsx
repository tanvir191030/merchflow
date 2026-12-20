import Link from 'next/link';
import { ArrowLeft, FolderX } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function StyleNotFound() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-120px)] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#4F46E5] shadow-2xs">
        <FolderX className="size-5 stroke-[1.75]" />
      </div>
      <h1 className="mt-4 text-base font-semibold text-[#0F172A]">
        Style order not found
      </h1>
      <p className="mt-1.5 text-[13px] leading-5 text-[#64748B]">
        This style may have been deleted or expired after a local in-memory server restart.
      </p>
      <div className="mt-5 flex items-center gap-2.5">
        <Button asChild>
          <Link href="/dashboard">
            <ArrowLeft className="size-4" />
            Back to Dashboard
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/styles">All Styles</Link>
        </Button>
      </div>
    </div>
  );
}
