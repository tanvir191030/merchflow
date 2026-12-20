'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

interface Crumb {
  label: string;
  href?: string;
  mono?: boolean;
}

function buildBreadcrumbs(pathname: string): Crumb[] {
  if (pathname === '/dashboard' || pathname === '/') {
    return [{ label: 'Dashboard' }];
  }
  if (pathname === '/styles') {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'All Styles' },
    ];
  }
  if (pathname.startsWith('/styles/')) {
    const id = pathname.split('/')[2] ?? '';
    return [
      { label: 'Styles', href: '/styles' },
      { label: id.length > 12 ? `Style ${id.slice(0, 8)}` : id, mono: true },
    ];
  }
  if (pathname === '/settings/rates') {
    return [
      { label: 'Master Data' },
      { label: 'Rate Cards' },
    ];
  }
  if (pathname === '/settings/contacts') {
    return [
      { label: 'Master Data' },
      { label: 'Department Contacts' },
    ];
  }
  return [{ label: 'MerchFlow AI' }];
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const crumbs = buildBreadcrumbs(pathname);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0">
      {crumbs.map((crumb, idx) => {
        const isLast = idx === crumbs.length - 1;
        return (
          <div key={`${crumb.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
            {idx > 0 && (
              <ChevronRight className="size-3.5 shrink-0 text-[#94A3B8]" />
            )}
            {crumb.href && !isLast ? (
              <Link
                href={crumb.href}
                className="truncate text-[13px] font-medium text-[#64748B] transition-colors hover:text-[#0F172A]"
              >
                {crumb.label}
              </Link>
            ) : (
              <span
                className={`truncate text-[13px] font-semibold text-[#0F172A] ${
                  crumb.mono ? 'font-mono tabular-nums' : ''
                }`}
              >
                {crumb.label}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}
