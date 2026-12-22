import { addDays, differenceInCalendarDays, format, isValid, parseISO } from 'date-fns';
import type { GarmentType } from '@/types/common';

export type TnaPhase = 'approvals' | 'fabric_mill' | 'production' | 'shipment';

export interface TnaMilestone {
  id: string;
  name: string;
  phase: TnaPhase;
  owner: string;
  criticalPath: boolean;
  plannedStartDay: number; // Offset from T=0 (Order Confirmation)
  plannedEndDay: number;
  simulatedStartDay: number;
  simulatedEndDay: number;
  plannedDate: string; // YYYY-MM-DD
  simulatedDate: string; // YYYY-MM-DD
  slipDays: number;
  status: 'on_track' | 'tight' | 'delayed';
  dependsOn: string[];
}

export interface TnaPlanInput {
  shipmentDateIso: string | null;
  garmentType: GarmentType;
  orderQty: number;
  hasEmbellishment: boolean;
  delayedMilestoneId: string | null;
  delayDays: number;
  extraSewingLine: boolean;
  anchorTodayIso?: string;
}

export interface TnaPlanResult {
  orderStartIso: string;
  targetExFactoryIso: string;
  projectedExFactoryIso: string;
  totalLeadDays: number;
  netSlipDays: number;
  riskLevel: 'on_track' | 'tight' | 'at_risk';
  milestones: TnaMilestone[];
  recoverySummary: string;
}

interface MilestoneBlueprint {
  id: string;
  name: string;
  phase: TnaPhase;
  owner: string;
  criticalPath: boolean;
  durationDays: number;
  dependsOn: string[];
}

function isoDate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

/**
 * Deterministic Bangladesh RMG Time & Action (T&A) Critical Path Engine.
 * Schedules forward/reverse from Ex-Factory Shipment Date and cascades upstream delays.
 */
export function buildTnaPlan(input: TnaPlanInput): TnaPlanResult {
  const today = input.anchorTodayIso ? parseISO(input.anchorTodayIso) : new Date();
  const safeToday = isValid(today) ? today : new Date();

  const parsedShip = input.shipmentDateIso ? parseISO(input.shipmentDateIso) : null;
  const targetShip =
    parsedShip && isValid(parsedShip) && differenceInCalendarDays(parsedShip, safeToday) >= 30
      ? parsedShip
      : addDays(safeToday, input.garmentType === 'woven' ? 80 : 70);

  const qty = Math.max(500, input.orderQty || 5000);
  const baseSewingDays = Math.min(24, Math.max(6, Math.ceil(qty / 650)));
  const activeSewingDays = input.extraSewingLine
    ? Math.max(4, Math.ceil(baseSewingDays * 0.6))
    : baseSewingDays;

  const fabricDays = input.garmentType === 'woven' ? 22 : 16;

  const blueprints: MilestoneBlueprint[] = [
    {
      id: 'order_freeze',
      name: 'Order & Tech Pack Freeze',
      phase: 'approvals',
      owner: 'Merchandising',
      criticalPath: true,
      durationDays: 3,
      dependsOn: [],
    },
    {
      id: 'lab_dip',
      name: 'Lab Dip & Shade Band Approval',
      phase: 'approvals',
      owner: 'Buyer / Dyeing',
      criticalPath: true,
      durationDays: 10,
      dependsOn: ['order_freeze'],
    },
    {
      id: 'yarn_booking',
      name: input.garmentType === 'woven' ? 'Greige Mill Fabric Booking' : 'Yarn & Knitting Mill Booking',
      phase: 'fabric_mill',
      owner: 'Knitting / Mill',
      criticalPath: true,
      durationDays: 5,
      dependsOn: ['order_freeze'],
    },
    {
      id: 'fit_sample',
      name: 'Fit Sample & Pattern Revision',
      phase: 'approvals',
      owner: 'Sample / CAD',
      criticalPath: false,
      durationDays: 12,
      dependsOn: ['order_freeze'],
    },
    {
      id: 'bulk_fabric',
      name: input.garmentType === 'woven' ? 'Woven Dyeing & Finishing In-House' : 'Bulk Knitting, Dyeing & Compacting',
      phase: 'fabric_mill',
      owner: 'Knitting & Dyeing',
      criticalPath: true,
      durationDays: fabricDays,
      dependsOn: ['lab_dip', 'yarn_booking'],
    },
    {
      id: 'trims_inhouse',
      name: 'Trims, Labels & Cartons In-House',
      phase: 'fabric_mill',
      owner: 'Store & Trims',
      criticalPath: false,
      durationDays: 18,
      dependsOn: ['order_freeze'],
    },
    {
      id: 'pp_sample',
      name: 'PP Sample & Pre-Prod Meeting',
      phase: 'approvals',
      owner: 'Sample & IE',
      criticalPath: true,
      durationDays: 6,
      dependsOn: ['fit_sample', 'lab_dip'],
    },
    {
      id: 'cutting_emb',
      name: input.hasEmbellishment
        ? 'Bulk Cutting & Print / Embroidery'
        : 'CAD Marker & Bulk Cutting',
      phase: 'production',
      owner: input.hasEmbellishment ? 'CAD + Emb/Print' : 'CAD & Cutting',
      criticalPath: true,
      durationDays: input.hasEmbellishment ? 7 : 4,
      dependsOn: ['bulk_fabric', 'pp_sample'],
    },
    {
      id: 'sewing_run',
      name: input.extraSewingLine
        ? 'Bulk Sewing Run (2-Line Fast Track)'
        : 'Bulk Sewing & Finishing Run',
      phase: 'production',
      owner: 'Production / IE',
      criticalPath: true,
      durationDays: activeSewingDays,
      dependsOn: ['cutting_emb', 'trims_inhouse'],
    },
    {
      id: 'fri_shipment',
      name: 'Final FRI Inspection & Ex-Factory',
      phase: 'shipment',
      owner: 'QA & Commercial',
      criticalPath: true,
      durationDays: 4,
      dependsOn: ['sewing_run'],
    },
  ];

  // Forward pass for planned schedule (with base sewing duration)
  const plannedEnd = new Map<string, number>();
  const plannedStart = new Map<string, number>();
  for (const bp of blueprints) {
    const start =
      bp.dependsOn.length === 0
        ? 0
        : Math.max(...bp.dependsOn.map((dep) => plannedEnd.get(dep) ?? 0));
    const dur = bp.id === 'sewing_run' ? baseSewingDays : bp.durationDays;
    plannedStart.set(bp.id, start);
    plannedEnd.set(bp.id, start + dur);
  }

  const plannedTotalDays = Math.max(...Array.from(plannedEnd.values()));
  const orderStartDate = addDays(targetShip, -plannedTotalDays);

  // Forward pass for simulated schedule (with delay cascade + optional 2nd sewing line recovery)
  const simEnd = new Map<string, number>();
  const simStart = new Map<string, number>();
  const safeDelay = Math.max(0, Math.min(20, Math.round(input.delayDays)));

  for (const bp of blueprints) {
    const depEnd =
      bp.dependsOn.length === 0
        ? 0
        : Math.max(...bp.dependsOn.map((dep) => simEnd.get(dep) ?? 0));
    const extraDelay = bp.id === input.delayedMilestoneId ? safeDelay : 0;
    const start = depEnd;
    const end = start + bp.durationDays + extraDelay;
    simStart.set(bp.id, start);
    simEnd.set(bp.id, end);
  }

  const projectedTotalDays = Math.max(...Array.from(simEnd.values()));
  const netSlipDays = projectedTotalDays - plannedTotalDays;
  const projectedExFactory = addDays(orderStartDate, projectedTotalDays);

  const milestones: TnaMilestone[] = blueprints.map((bp) => {
    const pStart = plannedStart.get(bp.id) ?? 0;
    const pEnd = plannedEnd.get(bp.id) ?? bp.durationDays;
    const sStart = simStart.get(bp.id) ?? pStart;
    const sEnd = simEnd.get(bp.id) ?? pEnd;
    const slip = Math.max(0, sEnd - pEnd);

    const status: TnaMilestone['status'] =
      slip === 0 ? 'on_track' : slip <= 2 ? 'tight' : 'delayed';

    return {
      id: bp.id,
      name: bp.name,
      phase: bp.phase,
      owner: bp.owner,
      criticalPath: bp.criticalPath,
      plannedStartDay: pStart,
      plannedEndDay: pEnd,
      simulatedStartDay: sStart,
      simulatedEndDay: sEnd,
      plannedDate: isoDate(addDays(orderStartDate, pEnd)),
      simulatedDate: isoDate(addDays(orderStartDate, sEnd)),
      slipDays: slip,
      status,
      dependsOn: bp.dependsOn,
    };
  });

  const riskLevel: TnaPlanResult['riskLevel'] =
    netSlipDays <= 0 ? 'on_track' : netSlipDays <= 3 ? 'tight' : 'at_risk';

  const savedByExtraLine = baseSewingDays - activeSewingDays;
  let recoverySummary = 'All critical path milestones meet target Ex-Factory Chattogram.';
  if (netSlipDays > 0) {
    recoverySummary = input.extraSewingLine
      ? `Even with 2-line fast track (-${savedByExtraLine}d), shipment slips +${netSlipDays}d — expedite upstream approval or air-freight samples.`
      : `Ex-Factory slips +${netSlipDays}d. Enable 2nd Sewing Line Fast-Track to recover up to ${Math.max(2, Math.floor(baseSewingDays * 0.4))} days.`;
  } else if (safeDelay > 0 && input.extraSewingLine) {
    recoverySummary = `Upstream +${safeDelay}d delay fully absorbed by 2-line sewing fast-track (-${savedByExtraLine}d). Ex-Factory protected!`;
  } else if (safeDelay > 0) {
    recoverySummary = `Upstream +${safeDelay}d delay stays within non-critical float — Ex-Factory unaffected.`;
  }

  return {
    orderStartIso: isoDate(orderStartDate),
    targetExFactoryIso: isoDate(targetShip),
    projectedExFactoryIso: isoDate(projectedExFactory),
    totalLeadDays: plannedTotalDays,
    netSlipDays,
    riskLevel,
    milestones,
    recoverySummary,
  };
}

export function formatTnaPlanText(styleNo: string, buyer: string, plan: TnaPlanResult): string {
  const lines = [
    `MerchFlow AI — T&A Critical Path Schedule`,
    `Style: ${styleNo} · Buyer: ${buyer}`,
    `Order Start: ${plan.orderStartIso} | Target Ex-Factory: ${plan.targetExFactoryIso} (${plan.totalLeadDays} days)`,
    plan.netSlipDays > 0
      ? `WARNING: Projected Ex-Factory ${plan.projectedExFactoryIso} (+${plan.netSlipDays} days slip)`
      : `Status: ON TRACK (Projected Ex-Factory: ${plan.projectedExFactoryIso})`,
    '',
    ...plan.milestones.map(
      (m, i) =>
        `${String(i + 1).padStart(2, '0')}. [${m.owner}] ${m.name} — Target: ${m.simulatedDate}${
          m.slipDays > 0 ? ` (+${m.slipDays}d slip)` : ''
        }`,
    ),
  ];
  return lines.join('\n');
}
