import { MonoNumber } from '@/components/shared/mono-number';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { fmtInt, fmtNum } from '@/lib/format';
import type { CostingResult } from '@/types/costing';
import type { ExtractedTechPack } from '@/types/techpack';

export function BulkBookingTable({
  effectiveTechPack,
  costing,
}: {
  effectiveTechPack: ExtractedTechPack;
  costing: CostingResult;
}) {
  const isKnit = effectiveTechPack.meta.garmentType === 'knit';
  const colorways = Array.from(
    new Set(costing.bulkFabric.map((b) => b.colorway)),
  );

  const rows = colorways.map((cw) => {
    const main = costing.bulkFabric.find(
      (b) => b.colorway === cw && (b.role === 'main' || b.role === 'woven'),
    );
    const rib = costing.bulkFabric.find(
      (b) => b.colorway === cw && b.role === 'rib',
    );
    const cones =
      costing.thread.conesByColor.find((c) => c.colorway === cw)?.cones ?? 0;
    const cartons =
      costing.cartons.byColor.find((c) => c.colorway === cw)?.cartons ?? 0;
    const orderPcs = Math.round((main?.dozens ?? 0) * 12);

    return {
      colorway: cw,
      orderPcs,
      dozens: main?.dozens ?? 0,
      mainFinished: main?.finishedQty ?? 0,
      mainBooking: main?.bookingQty ?? 0,
      ribBooking: rib?.bookingQty ?? 0,
      cones,
      cartons,
    };
  });

  const totals = rows.reduce(
    (acc, r) => ({
      orderPcs: acc.orderPcs + r.orderPcs,
      dozens: acc.dozens + r.dozens,
      mainFinished: acc.mainFinished + r.mainFinished,
      mainBooking: acc.mainBooking + r.mainBooking,
      ribBooking: acc.ribBooking + r.ribBooking,
      cones: acc.cones + r.cones,
      cartons: acc.cartons + r.cartons,
    }),
    {
      orderPcs: 0,
      dozens: 0,
      mainFinished: 0,
      mainBooking: 0,
      ribBooking: 0,
      cones: 0,
      cartons: 0,
    },
  );

  return (
    <section
      aria-label="Bulk Colorway Booking Table"
      className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="border-b border-[#E2E8F0] px-5 py-3.5">
        <h2 className="text-sm font-semibold text-[#0F172A]">
          Bulk Fabric &amp; Accessory Booking by Colorway
        </h2>
        <p className="text-xs text-[#64748B]">
          Physical purchase quantities use ceiling-per-colorway (<code className="font-mono">ceilSafe</code>) so yarn, cones, and cartons never run short.
        </p>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Colorway</TableHead>
            <TableHead className="text-right">Order Pcs</TableHead>
            <TableHead className="text-right">Dozens</TableHead>
            <TableHead className="text-right">
              {isKnit ? 'Main Finished (kg)' : 'Gross Yards'}
            </TableHead>
            <TableHead className="text-right">
              {isKnit ? 'Main Grey Booking (kg)' : 'Fabric Booking (yd)'}
            </TableHead>
            {isKnit && (
              <TableHead className="text-right">Rib Grey Booking (kg)</TableHead>
            )}
            <TableHead className="text-right">Thread Cones</TableHead>
            <TableHead className="text-right">Master Cartons</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.colorway} className="h-10">
              <TableCell className="font-medium text-[#0F172A]">
                {r.colorway}
              </TableCell>
              <TableCell className="text-right">
                <MonoNumber>{fmtInt(r.orderPcs)}</MonoNumber>
              </TableCell>
              <TableCell className="text-right">
                <MonoNumber className="text-[#64748B]">
                  {fmtNum(r.dozens, 1)}
                </MonoNumber>
              </TableCell>
              <TableCell className="text-right">
                <MonoNumber>{fmtNum(r.mainFinished, 2)}</MonoNumber>
              </TableCell>
              <TableCell className="text-right">
                <MonoNumber className="font-semibold text-[#4F46E5]">
                  {fmtInt(r.mainBooking)} {isKnit ? 'kg' : 'yd'}
                </MonoNumber>
              </TableCell>
              {isKnit && (
                <TableCell className="text-right">
                  <MonoNumber className="font-semibold text-[#0F172A]">
                    {fmtInt(r.ribBooking)} kg
                  </MonoNumber>
                </TableCell>
              )}
              <TableCell className="text-right">
                <MonoNumber>{fmtInt(r.cones)}</MonoNumber>
              </TableCell>
              <TableCell className="text-right">
                <MonoNumber>{fmtInt(r.cartons)}</MonoNumber>
              </TableCell>
            </TableRow>
          ))}
          <TableRow className="h-10 bg-[#EEF2FF]/60 font-semibold hover:bg-[#EEF2FF]/60">
            <TableCell className="text-[#0F172A]">Total Booking</TableCell>
            <TableCell className="text-right">
              <MonoNumber>{fmtInt(totals.orderPcs)}</MonoNumber>
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber>{fmtNum(totals.dozens, 1)}</MonoNumber>
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber>{fmtNum(totals.mainFinished, 2)}</MonoNumber>
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber className="text-[#4F46E5]">
                {fmtInt(totals.mainBooking)} {isKnit ? 'kg' : 'yd'}
              </MonoNumber>
            </TableCell>
            {isKnit && (
              <TableCell className="text-right">
                <MonoNumber>{fmtInt(totals.ribBooking)} kg</MonoNumber>
              </TableCell>
            )}
            <TableCell className="text-right">
              <MonoNumber>{fmtInt(totals.cones)}</MonoNumber>
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber>{fmtInt(totals.cartons)}</MonoNumber>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>
  );
}
