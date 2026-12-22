'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  useStyleWorkspace,
  type StyleWorkspaceInit,
} from '@/hooks/use-style-workspace';
import { InspectorTab } from './inspector/inspector-tab';
import { StyleHeader } from './style-header';
import { WorkspaceTabs, type WorkspaceTabKey } from './workspace-tabs';

function TabLoadingSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-4 px-4 py-5 lg:px-6 lg:py-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-24 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-24 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-24 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-24 animate-pulse rounded-xl border border-border bg-card" />
      </div>
      <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
    </div>
  );
}

const CostingTab = dynamic(
  () => import('./costing/costing-tab').then((m) => m.CostingTab),
  { loading: () => <TabLoadingSkeleton /> },
);

const TnaTab = dynamic(
  () => import('./tna/tna-tab').then((m) => m.TnaTab),
  { loading: () => <TabLoadingSkeleton /> },
);

const DispatchTab = dynamic(
  () => import('./dispatch/dispatch-tab').then((m) => m.DispatchTab),
  { loading: () => <TabLoadingSkeleton /> },
);

const AuditTimeline = dynamic(
  () => import('./audit/audit-timeline').then((m) => m.AuditTimeline),
  { loading: () => <TabLoadingSkeleton /> },
);

const VALID_TABS: WorkspaceTabKey[] = [
  'inspector',
  'costing',
  'tna',
  'dispatch',
  'audit',
];

export function StyleWorkspace({ init }: { init: StyleWorkspaceInit }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialTabParam = searchParams.get('tab') as WorkspaceTabKey | null;
  const [activeTab, setActiveTab] = React.useState<WorkspaceTabKey>(
    initialTabParam && VALID_TABS.includes(initialTabParam)
      ? initialTabParam
      : 'inspector',
  );
  const [confirmSignal, setConfirmSignal] = React.useState(0);

  const ws = useStyleWorkspace(init);

  const switchTab = React.useCallback(
    (tab: WorkspaceTabKey) => {
      setActiveTab(tab);
      const next = new URLSearchParams(searchParams.toString());
      next.set('tab', tab);
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const openGapCount = ws.style.criticalGapCount + ws.style.warningGapCount;
  const departmentDrafts = ws.style.departmentDrafts ?? [];
  const approvedDeptCount = departmentDrafts.filter(
    (d) => d.approved && (d.channels.email || d.channels.whatsapp),
  ).length;
  const buyerContact = ws.contacts.find(
    (c) => c.department === 'buyer_clarification' && c.isActive,
  );

  const handleJumpToGaps = () => {
    switchTab('inspector');
    setTimeout(() => {
      document
        .getElementById('gap-radar')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handlePrimaryAction = () => {
    if (activeTab === 'dispatch') {
      setConfirmSignal((n) => n + 1);
    } else {
      switchTab('dispatch');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-56px)] flex-col bg-[#F8FAFC]">
      {/* Style Summary Header: scrolls naturally on mobile phones, sticky on md+ */}
      <div className="md:sticky md:top-14 md:z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <StyleHeader
          style={ws.style}
          saveState={ws.saveState}
          lastSavedAt={ws.lastSavedAt}
          onRetrySave={ws.retrySave}
          activeTab={activeTab}
          approvedDeptCount={approvedDeptCount}
          onJumpToGaps={handleJumpToGaps}
          onPrimaryAction={handlePrimaryAction}
        />
        <div className="hidden md:block">
          <WorkspaceTabs
            activeTab={activeTab}
            onChange={switchTab}
            openGapCount={openGapCount}
            hasCriticalGaps={ws.style.criticalGapCount > 0}
            approvedDeptCount={approvedDeptCount}
            logCount={ws.logs.length}
          />
        </div>
      </div>

      {/* Compact Sticky Tab Bar on Mobile Only (<768px) for Maximum Vertical Reading Space */}
      <div className="sticky top-14 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md md:hidden">
        <WorkspaceTabs
          activeTab={activeTab}
          onChange={switchTab}
          openGapCount={openGapCount}
          hasCriticalGaps={ws.style.criticalGapCount > 0}
          approvedDeptCount={approvedDeptCount}
          logCount={ws.logs.length}
        />
      </div>

      {/* Tab Content Panels */}
      <div className="flex-1">
        {activeTab === 'inspector' && (
          <InspectorTab
            style={ws.style}
            effectiveTechPack={ws.effectiveTechPack}
            techpackUrl={ws.techpackUrl}
            buyerContact={buyerContact}
            onApplyOverride={ws.setOverride}
            onClearOverride={ws.clearOverride}
            onToggleEmail={ws.toggleGapEmail}
            onSaveBuyerEmail={ws.updateBuyerEmail}
            onResetBuyerEmail={ws.resetBuyerEmail}
            onGoToDispatch={() => switchTab('dispatch')}
          />
        )}

        {activeTab === 'costing' && (
          <CostingTab
            style={ws.style}
            effectiveTechPack={ws.effectiveTechPack}
            refreshingRates={ws.refreshingRates}
            onUpdateParams={ws.updateParams}
            onRefreshRates={() => void ws.refreshRates()}
            onExported={() => void ws.syncAfterExternalWrite()}
          />
        )}

        {activeTab === 'tna' && (
          <TnaTab
            style={ws.style}
            effectiveTechPack={ws.effectiveTechPack}
          />
        )}

        {activeTab === 'dispatch' && (
          <DispatchTab
            styleId={ws.style.id}
            payloads={departmentDrafts}
            isProvisional={Boolean(ws.style.costingResult?.isProvisional)}
            confirmSignal={confirmSignal}
            onUpdateDraft={ws.updateDepartmentDraft}
            onResetDraft={ws.resetDepartmentDraft}
            onResetAllDrafts={ws.resetAllDepartmentDrafts}
            onStatusUpdated={ws.updateStatus}
            onLogsChanged={ws.reloadLogs}
          />
        )}

        {activeTab === 'audit' && (
          <AuditTimeline logs={ws.logs} onRefresh={ws.reloadLogs} />
        )}
      </div>
    </div>
  );
}
