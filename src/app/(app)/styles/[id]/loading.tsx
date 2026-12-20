import { Skeleton } from '@/components/ui/skeleton';

export default function StyleWorkspaceLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="border-b border-[#E2E8F0] bg-white px-6 py-4 space-y-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-6 w-64" />
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-6">
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-8 w-40" />
          </div>
          <Skeleton className="h-9 w-44 rounded-lg" />
        </div>
        <div className="flex items-center gap-4 pt-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-7 w-28" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 p-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <Skeleton className="h-[560px] w-full rounded-xl" />
        </div>
        <div className="space-y-4 xl:col-span-7">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
