import type { ProductCategory } from '@/types/common';
import { ceilSafe, round } from './numbers';

export interface IeOperation {
  id: string;
  name: string;
  machine: 'SNLS' | '4T OL' | 'Flatlock' | 'Buttonhole' | 'Bartack' | 'Manual';
  samMin: number;
}

export interface IeLineInput {
  operations: IeOperation[];
  operators: number;
  helpers: number;
  efficiencyPct: number;
  shiftHours: number;
  cpmUsd: number;
  linesAllocated: number;
  orderQty: number;
}

export interface IeLineResult {
  totalSamMin: number;
  totalManpower: number;
  dailyOutputPerLine: number;
  hourlyOutputPerLine: number;
  totalDailyOutput: number;
  cmPerPcUsd: number;
  cmPerDzUsd: number;
  sewingDaysRequired: number;
  manMinutesPerDay: number;
}

const OPERATION_TEMPLATES: Record<ProductCategory, Array<Omit<IeOperation, 'id'>>> = {
  polo: [
    { name: 'Placket fuse, box & topstitch', machine: 'SNLS', samMin: 3.1 },
    { name: 'Shoulder join with mobilon tape', machine: '4T OL', samMin: 0.95 },
    { name: 'Rib collar attach & neck tape bind', machine: 'SNLS', samMin: 2.35 },
    { name: 'Sleeve rib cuff join & set sleeve', machine: '4T OL', samMin: 1.85 },
    { name: 'Side seam join + bottom vent slit', machine: '4T OL', samMin: 1.9 },
    { name: 'Bottom hem flatlock coverstitch', machine: 'Flatlock', samMin: 1.15 },
    { name: 'Buttonhole (2-3x) & button attach', machine: 'Buttonhole', samMin: 1.25 },
    { name: 'Thread trim, final check & steam press', machine: 'Manual', samMin: 1.45 },
  ],
  tshirt: [
    { name: 'Shoulder join with clear elastic', machine: '4T OL', samMin: 0.75 },
    { name: 'Rib neckband loop & attach', machine: '4T OL', samMin: 1.1 },
    { name: 'Back neck binding tape topstitch', machine: 'SNLS', samMin: 0.85 },
    { name: 'Sleeve attach (left & right)', machine: '4T OL', samMin: 1.15 },
    { name: 'Side seam closing', machine: '4T OL', samMin: 1.05 },
    { name: 'Sleeve & bottom hem coverstitch', machine: 'Flatlock', samMin: 1.3 },
    { name: 'Main/care label attach & thread trim', machine: 'SNLS', samMin: 0.9 },
  ],
  sweatshirt: [
    { name: 'Shoulder join with mobilon tape', machine: '4T OL', samMin: 0.9 },
    { name: 'Rib crew neckband & V-insert topstitch', machine: 'Flatlock', samMin: 1.95 },
    { name: 'Set sleeves & armhole coverstitch', machine: '4T OL', samMin: 2.15 },
    { name: 'Side seam closing', machine: '4T OL', samMin: 1.45 },
    { name: 'Rib cuff & bottom waistband attach', machine: '4T OL', samMin: 2.35 },
    { name: 'Main/care label attach & final check', machine: 'SNLS', samMin: 1.1 },
  ],
  hoodie: [
    { name: '2-piece hood seam & eyelet drawcord', machine: '4T OL', samMin: 2.4 },
    { name: 'Kangaroo pocket hem & attach', machine: 'SNLS', samMin: 2.8 },
    { name: 'Shoulder join & hood attach to neck', machine: '4T OL', samMin: 2.1 },
    { name: 'Sleeve attach & side seam closing', machine: '4T OL', samMin: 2.5 },
    { name: 'Rib cuff & bottom waistband attach', machine: '4T OL', samMin: 2.6 },
    { name: 'Coverstitch topseam (armhole & hood)', machine: 'Flatlock', samMin: 2.2 },
    { name: 'Bartack pocket corners & final check', machine: 'Bartack', samMin: 1.6 },
  ],
  shirt: [
    { name: 'Collar fuse, turn, run-stitch & band', machine: 'SNLS', samMin: 4.2 },
    { name: 'Front placket & chest pocket attach', machine: 'SNLS', samMin: 2.9 },
    { name: 'Back yoke attach & shoulder join', machine: 'SNLS', samMin: 2.1 },
    { name: 'Sleeve placket, cuff & set sleeve', machine: 'SNLS', samMin: 4.5 },
    { name: 'Side seam feed-off-arm & bottom hem', machine: 'SNLS', samMin: 2.6 },
    { name: 'Buttonholes (8x) & button attach', machine: 'Buttonhole', samMin: 2.4 },
    { name: 'Final steam press & inspection', machine: 'Manual', samMin: 2.1 },
  ],
  trouser: [
    { name: 'Front slant pockets & coin pocket', machine: 'SNLS', samMin: 3.8 },
    { name: 'Zipper fly J-stitch & front rise', machine: 'SNLS', samMin: 3.2 },
    { name: 'Back welt pockets & darts', machine: 'SNLS', samMin: 4.1 },
    { name: 'Inseam & outseam join + topstitch', machine: '4T OL', samMin: 2.9 },
    { name: 'Waistband attach & 7 belt loops', machine: 'SNLS', samMin: 3.6 },
    { name: 'Bartacks (12x), buttonhole & bottom hem', machine: 'Bartack', samMin: 2.7 },
  ],
  shorts: [
    { name: 'Side seam pockets & back patch pocket', machine: 'SNLS', samMin: 2.6 },
    { name: 'Front & back rise join', machine: '4T OL', samMin: 1.45 },
    { name: 'Inseam & outseam join', machine: '4T OL', samMin: 1.65 },
    { name: 'Elasticated waistband & drawcord eyelet', machine: 'Flatlock', samMin: 2.2 },
    { name: 'Leg opening hem & pocket bartacks', machine: 'Bartack', samMin: 1.4 },
  ],
  dress: [
    { name: 'Bodice darts, princess seams & neck facing', machine: 'SNLS', samMin: 3.4 },
    { name: 'Invisible back zipper attach', machine: 'SNLS', samMin: 2.2 },
    { name: 'Skirt gather & waist join', machine: '4T OL', samMin: 2.6 },
    { name: 'Sleeve set, side seam & bottom blind hem', machine: 'SNLS', samMin: 3.3 },
    { name: 'Final press & QA check', machine: 'Manual', samMin: 1.8 },
  ],
  jacket: [
    { name: 'Front welt pockets & zipper tape attach', machine: 'SNLS', samMin: 5.5 },
    { name: 'Shell body join & quilting/lining assembly', machine: 'SNLS', samMin: 6.4 },
    { name: 'Stand collar & hood zipper attach', machine: 'SNLS', samMin: 4.2 },
    { name: 'Two-piece sleeve & rib storm cuff', machine: 'SNLS', samMin: 4.8 },
    { name: 'Bagging lining, topstitch & snap buttons', machine: 'SNLS', samMin: 5.1 },
  ],
  other: [
    { name: 'Primary front/back panel assembly', machine: '4T OL', samMin: 2.2 },
    { name: 'Neckline / waist finishing', machine: 'SNLS', samMin: 1.9 },
    { name: 'Side seam & sleeve assembly', machine: '4T OL', samMin: 2.1 },
    { name: 'Hemming & reinforcement bartack', machine: 'Flatlock', samMin: 1.5 },
    { name: 'Labeling, trim & final QA', machine: 'Manual', samMin: 1.3 },
  ],
};

export function getDefaultIeOperations(category: ProductCategory): IeOperation[] {
  const list = OPERATION_TEMPLATES[category] ?? OPERATION_TEMPLATES.other;
  return list.map((op, i) => ({
    ...op,
    id: `${category}-op-${i + 1}`,
  }));
}

export function getDefaultIeLineInput(
  category: ProductCategory,
  orderQty: number,
): IeLineInput {
  const operations = getDefaultIeOperations(category);
  const isComplex =
    category === 'jacket' || category === 'trouser' || category === 'shirt';
  return {
    operations,
    operators: isComplex ? 32 : 24,
    helpers: isComplex ? 8 : 6,
    efficiencyPct: isComplex ? 58 : 62,
    shiftHours: 8,
    cpmUsd: 0.048, // Realistic Bangladesh export factory CPM ($0.042–$0.055/min)
    linesAllocated: orderQty > 10000 ? 2 : 1,
    orderQty: Math.max(12, orderQty || 3000),
  };
}

/**
 * Deterministic BUTEX Industrial Engineering (IE) Line & CM Engine.
 * Formulas:
 *   Daily Output / Line = floor((Operators × ShiftHours × 60 × Eff%) / TotalSAM)
 *   CM / pc ($)         = (TotalSAM × CPM) / (Eff% / 100)
 *   CM / dz ($)         = CM / pc × 12
 *   Sewing Days         = ceil(OrderQty / (DailyOutputPerLine × LinesAllocated))
 */
export function computeIeLine(input: IeLineInput): IeLineResult {
  const totalSamMin = round(
    Math.max(
      0.5,
      input.operations.reduce(
        (sum, op) => sum + (Number.isFinite(op.samMin) && op.samMin > 0 ? op.samMin : 0),
        0,
      ),
    ),
    2,
  );

  const operators = Math.max(1, Math.round(input.operators));
  const helpers = Math.max(0, Math.round(input.helpers));
  const effRatio = Math.min(0.95, Math.max(0.25, input.efficiencyPct / 100));
  const shiftHours = Math.min(12, Math.max(4, input.shiftHours));
  const cpmUsd = Math.max(0.01, input.cpmUsd);
  const lines = Math.max(1, Math.round(input.linesAllocated));
  const orderQty = Math.max(12, Math.round(input.orderQty));

  const manMinutesPerDay = round(operators * shiftHours * 60, 0);
  const dailyOutputPerLine = Math.max(
    1,
    Math.floor((manMinutesPerDay * effRatio) / totalSamMin),
  );
  const hourlyOutputPerLine = Math.max(1, Math.round(dailyOutputPerLine / shiftHours));
  const totalDailyOutput = dailyOutputPerLine * lines;

  const cmPerPcUsd = round((totalSamMin * cpmUsd) / effRatio, 4);
  const cmPerDzUsd = round(cmPerPcUsd * 12, 2);
  const sewingDaysRequired = ceilSafe(orderQty / totalDailyOutput);

  return {
    totalSamMin,
    totalManpower: operators + helpers,
    dailyOutputPerLine,
    hourlyOutputPerLine,
    totalDailyOutput,
    cmPerPcUsd,
    cmPerDzUsd,
    sewingDaysRequired,
    manMinutesPerDay,
  };
}
