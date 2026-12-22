'use client';

import { AlertCircle, AlertTriangle } from 'lucide-react';
import type { CostingParamsPatch } from '@/types/api';
import type { StyleRecord } from '@/types/db';
import type { ExtractedTechPack } from '@/types/techpack';
import { BomCostTable } from './bom-cost-table';
import { BulkBookingTable } from './bulk-booking-table';
import { ConsumptionSummary } from './consumption-summary';
import { FobDonut } from './fob-donut';
import { FobNegotiatorCard } from './fob-negotiator-card';
import { FormulaCardGrid } from './formula-card';
import { IeSamCalculatorCard } from './ie-sam-calculator-card';
import { ParameterPanel } from './parameter-panel';

export function CostingTab({
  style,
  effectiveTechPack,
  refreshingRates,
  onUpdateParams,
  onRefreshRates,
  onExported,
}: {
  style: StyleRecord;
  effectiveTechPack: ExtractedTechPack;
  refreshingRates: boolean;
  onUpdateParams: (patch: CostingParamsPatch) => void;
  onRefreshRates: () => void;
  onExported: () => void;
}) {
  const costing = style.costingResult;

  if (!costing || costing.blocked) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6">
        <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-6 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#9F1239]">
            <AlertCircle className="size-5 text-[#E11D48]" />
            Costing Blocked — Missing Primary Points of Measure (POM)
          </div>
          <p className="text-xs text-[#9F1239]">
            Deterministic fabric consumption cannot compute without primary garment dimensions. Resolve the missing POMs below:
          </p>
          <ul className="list-disc pl-5 text-xs font-mono text-[#9F1239] space-y-1">
            {(costing?.blockers ?? ['No costing computed']).map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 lg:px-6 lg:py-6">
      {/* Engine Warnings Banner (if any) */}
      {costing.warnings.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#D97706]" />
          <div className="space-y-0.5">
            <p className="font-semibold">Costing Calculation Notices</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {costing.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Top 5/7 Split: Parameter Panel + FOB Donut */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <ParameterPanel
            garmentType={style.garmentType}
            sizes={style.extractedData.measurements.sizes}
            params={style.costingParams}
            refreshingRates={refreshingRates}
            onUpdateParams={onUpdateParams}
            onRefreshRates={onRefreshRates}
          />
        </div>
        <div className="xl:col-span-7">
          <FobDonut
            styleId={style.id}
            styleNo={style.styleNo}
            incoterm={effectiveTechPack.orderQuantities.incoterm}
            params={style.costingParams}
            costing={costing}
            onExported={onExported}
          />
        </div>
      </div>

      {/* Horizontal Consumption Pipeline Strip */}
      <ConsumptionSummary costing={costing} params={style.costingParams} />

      {/* Buyer Target-FOB Negotiator (Reverse Costing Simulator) */}
      <FobNegotiatorCard
        techPack={style.extractedData}
        missingFields={style.missingFields}
        params={style.costingParams}
        costing={costing}
        onUpdateParams={onUpdateParams}
      />

      {/* Industrial Engineering SAM -> Auto CM/dz & Line Balancing */}
      <IeSamCalculatorCard
        productCategory={style.productCategory}
        orderQty={style.orderQty ?? effectiveTechPack.orderQuantities.totalQty ?? 3000}
        currentCmPerDz={costing.cost.cmPerDz}
        onApplyCmPerDz={onUpdateParams}
      />

      {/* Deterministic Formula Trace Cards */}
      <FormulaCardGrid trace={costing.trace} />

      {/* Itemized BOM Table */}
      <BomCostTable
        techPack={effectiveTechPack}
        params={style.costingParams}
        costing={costing}
        onUpdateParams={onUpdateParams}
      />

      {/* Bulk Colorway Booking Table */}
      <BulkBookingTable
        effectiveTechPack={effectiveTechPack}
        costing={costing}
      />
    </div>
  );
}
