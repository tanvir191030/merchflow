'use client';

import * as React from 'react';
import {
  Calculator,
  CalendarClock,
  FileSearch,
  History,
  Send,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type WorkspaceTabKey =
  | 'inspector'
  | 'costing'
  | 'tna'
  | 'dispatch'
  | 'audit';

interface TabItem {
  key: WorkspaceTabKey;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeTone?: 'rose' | 'amber' | 'indigo' | 'emerald';
}

export function WorkspaceTabs({
  activeTab,
  onChange,
  openGapCount,
  hasCriticalGaps,
  approvedDeptCount,
  logCount,
}: {
  activeTab: WorkspaceTabKey;
  onChange: (tab: WorkspaceTabKey) => void;
  openGapCount: number;
  hasCriticalGaps: boolean;
  approvedDeptCount: number;
  logCount: number;
}) {
  const tabs: TabItem[] = [
    {
      key: 'inspector',
      label: 'Tech Pack & Gaps',
      shortLabel: 'Inspector',
      icon: FileSearch,
      badge: openGapCount,
      badgeTone:
        openGapCount === 0
          ? 'emerald'
          : hasCriticalGaps
            ? 'rose'
            : 'amber',
    },
    {
      key: 'costing',
      label: 'FOB Costing & IE',
      shortLabel: 'Costing',
      icon: Calculator,
    },
    {
      key: 'tna',
      label: 'T&A Critical Path',
      shortLabel: 'T&A',
      icon: CalendarClock,
    },
    {
      key: 'dispatch',
      label: '1-Click Dispatch',
      shortLabel: 'Dispatch',
      icon: Send,
      badge: approvedDeptCount,
      badgeTone: 'indigo',
    },
    {
      key: 'audit',
      label: 'Audit Timeline',
      shortLabel: 'Audit',
      icon: History,
      badge: logCount > 0 ? logCount : undefined,
    },
  ];

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(tabs[(idx + 1) % tabs.length].key);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(tabs[(idx - 1 + tabs.length) % tabs.length].key);
    }
  };

  return (
    <div className="border-t border-[#F1F5F9] bg-white px-2.5 sm:px-4 lg:px-6">
      <div
        role="tablist"
        aria-label="Style workspace views"
        className="mf-no-scrollbar mx-auto flex max-w-[1440px] items-center gap-0.5 sm:gap-1 overflow-x-auto pr-4"
      >
        {tabs.map((tab, idx) => {
          const isActive = activeTab === tab.key;
          const Icon = tab.icon;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onChange(tab.key)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                'relative flex h-11 shrink-0 items-center gap-1.5 px-2.5 text-[12.5px] sm:text-[13px] font-medium transition-colors outline-none focus-visible:text-[#4F46E5] cursor-pointer whitespace-nowrap xl:px-3',
                isActive
                  ? 'font-semibold text-[#4F46E5]'
                  : 'text-[#64748B] hover:text-[#0F172A]',
              )}
            >
              <Icon
                className={cn(
                  'size-3.5 sm:size-4 stroke-[1.75]',
                  isActive ? 'text-[#4F46E5]' : 'text-[#94A3B8]',
                )}
              />
              <span className="hidden xl:inline">{tab.label}</span>
              <span className="xl:hidden">{tab.shortLabel}</span>

              {tab.badge !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums',
                    tab.badgeTone === 'rose' &&
                      'bg-[#FFF1F2] text-[#9F1239] border border-[#FECDD3]',
                    tab.badgeTone === 'amber' &&
                      'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]',
                    tab.badgeTone === 'indigo' &&
                      'bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]',
                    tab.badgeTone === 'emerald' &&
                      'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]',
                    !tab.badgeTone &&
                      'bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]',
                  )}
                >
                  {tab.badge}
                </span>
              )}

              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#4F46E5] dark:bg-[#6366F1]"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
