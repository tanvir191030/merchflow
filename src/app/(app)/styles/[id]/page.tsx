import * as React from 'react';
import { notFound } from 'next/navigation';
import { StyleWorkspace } from '@/components/workspace/style-workspace';
import { getServerEnv } from '@/lib/env';
import { getRepo } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export default async function StyleWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const repo = getRepo();
  const env = getServerEnv();

  const style = await repo.getStyle(id);
  if (!style) {
    notFound();
  }

  const [rates, checklist, contacts, initialLogs, techpackUrl] =
    await Promise.all([
      repo.listRates({ activeOnly: true }),
      repo.listChecklist(),
      repo.listContacts({ activeOnly: true }),
      repo.listLogs(id),
      style.techpackPath
        ? repo
            .createSignedUrl('techpacks', style.techpackPath, 3600)
            .catch(() => null)
        : Promise.resolve(null),
    ]);

  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] p-6">
          <div className="h-40 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
        </div>
      }
    >
      <StyleWorkspace
        init={{
          style,
          rates,
          checklist,
          contacts,
          factoryName: env.FACTORY_NAME,
          initialLogs,
          techpackUrl,
        }}
      />
    </React.Suspense>
  );
}
