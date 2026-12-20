import Link from 'next/link';
import { Plus } from 'lucide-react';
import { DemoTechpackButton } from '@/components/dashboard/demo-techpack-button';
import { RecentStylesTable } from '@/components/dashboard/recent-styles-table';
import { Button } from '@/components/ui/button';
import { getRepo } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export default async function AllStylesPage() {
  const styles = await getRepo().listStyles({ limit: 200 });

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-5 lg:px-6 lg:py-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold leading-7 tracking-[-0.015em] text-[#0F172A]">
            All Style Orders
          </h1>
          <p className="text-[13.5px] leading-5 text-[#64748B]">
            Full directory of extracted buyer tech packs, missing-info radar statuses, and FOB costings.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <DemoTechpackButton variant="inline" />
          <Button asChild variant="outline">
            <Link href="/dashboard?upload=1">
              <Plus className="size-4" />
              Upload PDF
            </Link>
          </Button>
        </div>
      </div>

      <RecentStylesTable
        initialStyles={styles}
        title="Style Directory"
        showViewAll={false}
      />
    </div>
  );
}
