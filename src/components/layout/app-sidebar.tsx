'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FolderKanban,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Sliders,
  Users,
} from 'lucide-react';
import { useCapabilities } from '@/components/providers/capabilities-provider';
import { BrandLogo } from '@/components/shared/brand-logo';
import { Kbd } from '@/components/shared/kbd';
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface SidebarContextValue {
  collapsed: boolean;
  setCollapsed: (next: boolean) => void;
  toggleCollapsed: () => void;
  mobileOpen: boolean;
  setMobileOpen: (next: boolean) => void;
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null);
const STORAGE_KEY = 'mf_sidebar_collapsed';

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsedState] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === '1') setCollapsedState(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setCollapsed = React.useCallback((next: boolean) => {
    setCollapsedState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleCollapsed = React.useCallback(() => {
    setCollapsedState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Global Ctrl+B / Cmd+B shortcut
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        toggleCollapsed();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleCollapsed]);

  const value = React.useMemo(
    () => ({
      collapsed,
      setCollapsed,
      toggleCollapsed,
      mobileOpen,
      setMobileOpen,
    }),
    [collapsed, setCollapsed, toggleCollapsed, mobileOpen],
  );

  return (
    <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
  );
}

export function useSidebar(): SidebarContextValue {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) {
    throw new Error('useSidebar must be used inside SidebarProvider');
  }
  return ctx;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
  matchPrefix?: boolean;
}

function SidebarContentInner({
  styleCount,
  collapsed,
  onNavigate,
  onToggleCollapse,
  showCollapseButton,
}: {
  styleCount: number;
  collapsed: boolean;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
  showCollapseButton: boolean;
}) {
  const pathname = usePathname();
  const capabilities = useCapabilities();

  const workspaceNav: NavItem[] = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    {
      label: 'All Styles',
      href: '/styles',
      icon: FolderKanban,
      count: styleCount,
      matchPrefix: true,
    },
  ];

  const masterDataNav: NavItem[] = [
    { label: 'Rate Cards', href: '/settings/rates', icon: Sliders },
    { label: 'Department Contacts', href: '/settings/contacts', icon: Users },
  ];

  const isActive = (item: NavItem) => {
    if (item.href === '/dashboard') return pathname === '/dashboard';
    if (item.matchPrefix) {
      return pathname === item.href || pathname.startsWith(`${item.href}/`);
    }
    return pathname === item.href;
  };

  const renderLink = (item: NavItem) => {
    const active = isActive(item);
    const Icon = item.icon;
    const linkEl = (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        className={cn(
          'relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] font-medium transition-colors',
          collapsed && 'justify-center px-0',
          active
            ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
            : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
        )}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1/2 h-[18px] w-[3px] -translate-y-1/2 rounded-r-full bg-[#4F46E5]"
          />
        )}
        <Icon
          className={cn(
            'size-4 shrink-0 stroke-[1.75]',
            active ? 'text-[#4F46E5]' : 'text-[#64748B]',
          )}
        />
        {!collapsed && (
          <>
            <span className="truncate flex-1">{item.label}</span>
            {item.count !== undefined && (
              <span
                className={cn(
                  'rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                  active
                    ? 'bg-white/80 text-[#4F46E5]'
                    : 'bg-[#F1F5F9] text-[#64748B]',
                )}
              >
                {item.count}
              </span>
            )}
          </>
        )}
      </Link>
    );

    if (collapsed) {
      return (
        <Tooltip key={item.href}>
          <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
          <TooltipContent side="right" className="flex items-center gap-2">
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span className="font-mono text-[11px] opacity-80">
                {item.count}
              </span>
            )}
          </TooltipContent>
        </Tooltip>
      );
    }

    return linkEl;
  };

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Block (56px, flush with Topbar border) */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-[#E2E8F0] px-3',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <Link
          href="/"
          onClick={onNavigate}
          className="group flex items-center min-w-0"
        >
          <BrandLogo size="sm" showWordmark={!collapsed} />
        </Link>

        {showCollapseButton && !collapsed && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="flex size-7 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer"
              >
                <PanelLeftClose className="size-4 stroke-[1.75]" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="flex items-center gap-1.5">
              <span>Collapse</span>
              <Kbd className="border-white/20 bg-white/10 text-white">Ctrl+B</Kbd>
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2.5 py-2">
        <div>
          {!collapsed && (
            <p className="px-2.5 pt-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Workspace
            </p>
          )}
          <div className="space-y-0.5">{workspaceNav.map(renderLink)}</div>
        </div>

        <div className={collapsed ? 'mt-4 pt-4 border-t border-[#F1F5F9]' : 'mt-2'}>
          {!collapsed && (
            <p className="px-2.5 pt-4 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Master Data
            </p>
          )}
          <div className="space-y-0.5">{masterDataNav.map(renderLink)}</div>
        </div>
      </nav>

      {/* Expand Button when collapsed */}
      {showCollapseButton && collapsed && (
        <div className="flex justify-center pb-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                className="flex size-8 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer"
              >
                <PanelLeftOpen className="size-4 stroke-[1.75]" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Expand sidebar (Ctrl+B)</TooltipContent>
          </Tooltip>
        </div>
      )}

      {/* Footer Capability Pod — pb-14 prevents overlap with Next.js bottom-left dev badge */}
      <div className="shrink-0 border-t border-[#E2E8F0] px-2.5 pt-2.5 pb-14">
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex flex-col items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2">
                <span
                  className={cn(
                    'size-2 rounded-full',
                    capabilities.supabase ? 'bg-[#059669]' : 'bg-[#D97706]',
                  )}
                />
                <span
                  className={cn(
                    'size-2 rounded-full',
                    capabilities.gemini ? 'bg-[#059669]' : 'bg-[#D97706]',
                  )}
                />
                <span
                  className={cn(
                    'size-2 rounded-full',
                    capabilities.liveDispatchAvailable
                      ? 'bg-[#059669]'
                      : 'bg-[#D97706]',
                  )}
                />
              </div>
            </TooltipTrigger>
            <TooltipContent side="right">
              DB: {capabilities.supabase ? 'Supabase' : 'In-Memory'} · AI:{' '}
              {capabilities.gemini ? 'Vision AI' : 'Fallback'} · Dispatch:{' '}
              {capabilities.liveDispatchAvailable ? 'Live Ready' : 'Simulation'}
            </TooltipContent>
          </Tooltip>
        ) : (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              System Health
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-medium text-[#334155]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    'size-1.5 rounded-full',
                    capabilities.supabase ? 'bg-[#059669]' : 'bg-[#D97706]',
                  )}
                />
                DB
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    'size-1.5 rounded-full',
                    capabilities.gemini ? 'bg-[#059669]' : 'bg-[#D97706]',
                  )}
                />
                Vision AI
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    'size-1.5 rounded-full',
                    capabilities.liveDispatchAvailable
                      ? 'bg-[#059669]'
                      : 'bg-[#D97706]',
                  )}
                />
                SMTP/WA
              </span>
            </div>
            <p className="mt-2 font-mono text-[10.5px] text-[#64748B]">
              BUTEX RMG Thesis · v1.0
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function AppSidebar({ styleCount }: { styleCount: number }) {
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar();

  return (
    <>
      {/* Desktop persistent sidebar (>=1024px) */}
      <aside
        aria-label="Sidebar"
        className={cn(
          'hidden lg:block shrink-0 border-r border-[#E2E8F0] bg-white transition-[width] duration-200 ease-out sticky top-0 h-screen',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        <SidebarContentInner
          styleCount={styleCount}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
          showCollapseButton
        />
      </aside>

      {/* Mobile & Tablet Drawer (<1024px) */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 p-0 sm:max-w-[260px]">
          <SheetTitle className="sr-only">MerchFlow AI Navigation</SheetTitle>
          <SidebarContentInner
            styleCount={styleCount}
            collapsed={false}
            onNavigate={() => setMobileOpen(false)}
            showCollapseButton={false}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
