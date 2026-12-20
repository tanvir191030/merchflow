import { ArrowRight } from 'lucide-react';
import { MonoNumber } from '@/components/shared/mono-number';
import { fmtKg, fmtNum, fmtYds } from '@/lib/format';
import type { CostingParams, CostingResult } from '@/types/costing';

export function ConsumptionSummary({
  costing,
  params,
}: {
  costing: CostingResult;
  params: CostingParams;
}) {
  if (costing.knit) {
    const main = costing.knit.fabrics.find((f) => f.role === 'main');
    const rib = costing.knit.fabrics.find((f) => f.role === 'rib');

    const stages = [
      {
        label: 'Main Pattern Area',
        value: `${fmtNum(main?.netAreaCm2 ?? 0, 0)} cm²`,
        sub: `SF ×${costing.knit.shrinkFactor.toFixed(4)}`,
      },
      {
        label: 'Net Weight',
        value: fmtKg(main?.netKgPerDz ?? 0, 3),
        sub: `@ ${main?.gsm ?? 0} GSM / dz`,
      },
      {
        label: `Finished (+${params.knit.cuttingWastagePct}%)`,
        value: fmtKg(main?.finishedKgPerDz ?? 0, 3),
        sub: 'After cutting wastage',
      },
      {
        label: `Grey Booking (÷${(1 - params.knit.processLossPct / 100).toFixed(2)})`,
        value: fmtKg(main?.greyKgPerDz ?? 0, 3),
        sub: rib
          ? `+ Rib ${fmtKg(rib.greyKgPerDz, 3)} = ${fmtKg(costing.knit.totalGreyKgPerDz, 3)} total`
          : 'Total grey booking / dz',
        highlight: true,
      },
    ];

    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map((st, idx) => (
            <div
              key={st.label}
              className={`relative rounded-lg border p-3 ${
                st.highlight
                  ? 'border-[#C7D2FE] bg-[#EEF2FF]/60'
                  : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
                  {st.label}
                </span>
                {idx < stages.length - 1 && (
                  <ArrowRight className="hidden size-3.5 text-[#94A3B8] lg:block" />
                )}
              </div>
              <MonoNumber
                className={`mt-1 block text-base font-semibold ${
                  st.highlight ? 'text-[#4F46E5]' : 'text-[#0F172A]'
                }`}
              >
                {st.value}
              </MonoNumber>
              <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                {st.sub}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (costing.woven) {
    const stages = [
      {
        label: 'Calculation Mode',
        value:
          costing.woven.mode === 'marker' ? 'CAD Marker' : 'Pre-Marker Rect.',
        sub:
          costing.woven.totalPieceAreaIn2 !== null
            ? `Area ${fmtNum(costing.woven.totalPieceAreaIn2, 1)} in²`
            : `${params.woven.markerLengthIn ?? 0}" / ${params.woven.garmentsPerMarker ?? 0} pcs`,
      },
      {
        label: 'Net Consumption',
        value: `${fmtYds(costing.woven.ydsPerDzNet, 2)}/dz`,
        sub: 'Before spreading wastage',
      },
      {
        label: `Gross (+${params.woven.wastagePct}%)`,
        value: `${fmtYds(costing.woven.ydsPerDzGross, 2)}/dz`,
        sub: `${fmtYds(costing.woven.ydsPerPc, 3)} / pc`,
        highlight: true,
      },
    ];

    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stages.map((st) => (
            <div
              key={st.label}
              className={`rounded-lg border p-3 ${
                st.highlight
                  ? 'border-[#C7D2FE] bg-[#EEF2FF]/60'
                  : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
                {st.label}
              </span>
              <MonoNumber
                className={`mt-1 block text-base font-semibold ${
                  st.highlight ? 'text-[#4F46E5]' : 'text-[#0F172A]'
                }`}
              >
                {st.value}
              </MonoNumber>
              <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                {st.sub}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
