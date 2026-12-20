import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardLoading() {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-5 lg:px-6 lg:py-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>

      {/* 4 KPI Skeleton Cards (exact 108px height) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex min-h-[108px] flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="size-7 rounded-lg" />
            </div>
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-3.5 w-36" />
          </div>
        ))}
      </div>

      {/* Dropzone + Demo Skeleton */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-8">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="mt-4 h-[176px] w-full rounded-xl" />
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-4">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="mt-3 h-5 w-48" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-5/6" />
          <Skeleton className="mt-6 h-10 w-full rounded-lg" />
        </div>
      </div>

      {/* Table Skeleton (exact 40px rows) */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
        <Skeleton className="h-5 w-40" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}
