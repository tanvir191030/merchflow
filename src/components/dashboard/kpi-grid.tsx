import {
  AlertTriangle,
  DollarSign,
  FolderKanban,
  Send,
} from 'lucide-react';
import { fmtInt, fmtUsd } from '@/lib/format';
import type { DashboardKpis } from '@/types/api';
import { KpiCard } from './kpi-card';

export interface KpiGridProps {
  kpis: DashboardKpis;
  knitCount?: number;
  wovenCount?: number;
}

export function KpiGrid({ kpis, knitCount, wovenCount }: KpiGridProps) {
  const hasGaps = kpis.openCriticalGaps > 0;
  const stylesCaption =
    knitCount !== undefined && wovenCount !== undefined && kpis.totalStyles > 0
      ? `${knitCount} Knit · ${wovenCount} Woven active`
      : 'Active pre-production styles';

  return (
    <section
      aria-label="Key merchandising metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <KpiCard
        index={0}
        label="Processed Styles"
        value={fmtInt(kpis.totalStyles)}
        caption={stylesCaption}
        icon={<FolderKanban className="size-4 stroke-[1.75]" />}
      />

      <KpiCard
        index={1}
        label="Average FOB / pc"
        value={kpis.avgFobPerPc !== null ? fmtUsd(kpis.avgFobPerPc, 2) : '—'}
        caption="Deterministic rate-card mean"
        icon={<DollarSign className="size-4 stroke-[1.75]" />}
      />

      <KpiCard
        index={2}
        label="Open Critical Gaps"
        value={fmtInt(kpis.openCriticalGaps)}
        valueClassName={
          hasGaps
            ? 'text-[#E11D48] dark:text-[#FB7185]'
            : 'text-[#059669] dark:text-[#10B981]'
        }
        badge={
          hasGaps ? (
            <span className="inline-flex items-center rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-semibold text-[#9F1239]">
              Needs buyer query
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#065F46]">
              Clear
            </span>
          )
        }
        caption={
          hasGaps
            ? 'Provisional assumptions active'
            : 'All critical specs clear'
        }
        icon={
          <AlertTriangle
            className={`size-4 stroke-[1.75] ${
              hasGaps
                ? 'text-[#E11D48] dark:text-[#FB7185]'
                : 'text-[#059669] dark:text-[#10B981]'
            }`}
          />
        }
      />

      <KpiCard
        index={3}
        label="Dispatches (7d)"
        value={fmtInt(kpis.dispatches7d)}
        caption="Audited Email & WhatsApp sends"
        icon={<Send className="size-4 stroke-[1.75]" />}
      />
    </section>
  );
}
