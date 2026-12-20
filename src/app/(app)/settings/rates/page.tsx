import { RatesTable } from '@/components/settings/rates-table';
import { getRepo } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export default async function RateCardsPage() {
  const rates = await getRepo().listRates({ activeOnly: false });

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 px-4 py-5 lg:px-6 lg:py-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold leading-7 tracking-[-0.015em] text-[#0F172A]">
          Bangladesh RMG Rate Cards
        </h1>
        <p className="text-[13.5px] leading-5 text-[#64748B]">
          Inline spreadsheet editor for yarn, knitting, dyeing, woven fabrics, trims, CM, and default costing parameters (USD, FOB Chattogram).
        </p>
      </div>

      <RatesTable initialRates={rates} />
    </div>
  );
}
