import { cookies } from 'next/headers';
import { AppSidebar, SidebarProvider } from '@/components/layout/app-sidebar';
import { Topbar } from '@/components/layout/topbar';
import { CapabilitiesProvider } from '@/components/providers/capabilities-provider';
import { DispatchModeProvider } from '@/components/providers/dispatch-mode-provider';
import { getCapabilities, getServerEnv } from '@/lib/env';
import { getRepo } from '@/lib/repo';
import type { DispatchMode } from '@/types/common';

export const dynamic = 'force-dynamic';

export default async function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const capabilities = getCapabilities();
  const env = getServerEnv();
  const cookieStore = await cookies();
  const cookieMode = cookieStore.get('mf_dispatch_mode')?.value;

  const initialMode: DispatchMode =
    cookieMode === 'live' || cookieMode === 'simulation'
      ? cookieMode
      : env.DISPATCH_DEFAULT_MODE;

  let activeStyleCount = 0;
  try {
    const styles = await getRepo().listStyles({ limit: 200 });
    activeStyleCount = styles.filter((s) => s.status !== 'archived').length;
  } catch (err) {
    console.error('[AppShellLayout] failed to fetch style count:', err);
  }

  return (
    <CapabilitiesProvider capabilities={capabilities}>
      <DispatchModeProvider initialMode={initialMode}>
        <SidebarProvider>
          <div className="flex min-h-screen w-full bg-[#F8FAFC]">
            <AppSidebar styleCount={activeStyleCount} />
            <div className="flex min-w-0 flex-1 flex-col">
              <Topbar />
              <main className="flex-1">{children}</main>
            </div>
          </div>
        </SidebarProvider>
      </DispatchModeProvider>
    </CapabilitiesProvider>
  );
}
