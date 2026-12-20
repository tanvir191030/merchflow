import * as React from 'react';
import { DemoTechpackButton } from '@/components/dashboard/demo-techpack-button';
import { KpiGrid } from '@/components/dashboard/kpi-grid';
import { RecentStylesTable } from '@/components/dashboard/recent-styles-table';
import { TextileHero } from '@/components/dashboard/textile-hero';
import { UploadDropzone } from '@/components/dashboard/upload-dropzone';
import { round } from '@/lib/numbers';
import { getRepo } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const repo = getRepo();
  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [allStyles, dispatches7d] = await Promise.all([
    repo.listStyles({ limit: 200 }),
    repo.countDispatchesSince(since7d),
  ]);

  const active = allStyles.filter((s) => s.status !== 'archived');
  const knitCount = active.filter((s) => s.garmentType === 'knit').length;
  const wovenCount = active.filter((s) => s.garmentType === 'woven').length;
  const fobs = active
    .map((s) => s.fobPerPc)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  const avgFobPerPc =
    fobs.length > 0
      ? round(fobs.reduce((a, b) => a + b, 0) / fobs.length, 4)
      : null;

  const openCriticalGaps = active.reduce((s, item) => s + item.criticalGapCount, 0);

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-5 lg:px-6 lg:py-6">
      {/* Animated Textile Hero Banner */}
      <TextileHero />

      {/* 4-Card KPI Grid */}
      <KpiGrid
        kpis={{
          totalStyles: active.length,
          avgFobPerPc,
          openCriticalGaps,
          dispatches7d,
        }}
        knitCount={knitCount}
        wovenCount={wovenCount}
      />

      {/* Upload Dropzone (8 cols) + Instant Demo Card (4 cols) */}
      <section
        aria-label="Ingest tech pack or launch demo"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div className="lg:col-span-8">
          <React.Suspense
            fallback={
              <div className="h-[260px] animate-pulse rounded-xl border border-border bg-card" />
            }
          >
            <UploadDropzone />
          </React.Suspense>
        </div>
        <div className="lg:col-span-4">
          <DemoTechpackButton variant="card" />
        </div>
      </section>

      {/* Recent Style Orders Table */}
      <RecentStylesTable
        initialStyles={allStyles.slice(0, 8)}
        title="Recent Style Orders"
        showViewAll={allStyles.length > 0}
      />
    </div>
  );
}
