'use client';

import * as React from 'react';
import { Info, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import type { RateUnit } from '@/types/costing';
import type { RateCardRecord, RateCategory } from '@/types/db';
import { EditableCell } from './editable-cell';

interface CategoryFilterDef {
  key: string;
  label: string;
  categories: RateCategory[] | null;
}

const CATEGORY_FILTERS: CategoryFilterDef[] = [
  { key: 'all', label: 'All', categories: null },
  { key: 'Yarn', label: 'Yarn', categories: ['Yarn'] },
  { key: 'Knitting', label: 'Knitting', categories: ['Knitting'] },
  { key: 'Dyeing', label: 'Dyeing', categories: ['Dyeing'] },
  { key: 'Fabric', label: 'Fabric', categories: ['Fabric'] },
  { key: 'Rib', label: 'Rib', categories: ['Rib'] },
  { key: 'Buttons', label: 'Buttons', categories: ['Buttons'] },
  { key: 'Zippers', label: 'Zippers', categories: ['Zippers'] },
  { key: 'Labels', label: 'Labels', categories: ['Labels'] },
  { key: 'Thread', label: 'Thread', categories: ['Thread'] },
  { key: 'PolyCarton', label: 'Poly & Carton', categories: ['Poly', 'Carton', 'Packing'] },
  { key: 'Deco', label: 'Emb/Print/Wash', categories: ['Embroidery', 'Print', 'Washing'] },
  { key: 'CM', label: 'CM', categories: ['CM'] },
  { key: 'Parameter', label: 'Parameters', categories: ['Parameter'] },
];

const ALL_CATEGORIES: RateCategory[] = [
  'Yarn', 'Knitting', 'Dyeing', 'Fabric', 'Rib', 'Buttons', 'Zippers',
  'Labels', 'Thread', 'Poly', 'Carton', 'Packing', 'Embroidery', 'Print',
  'Washing', 'CM', 'Parameter',
];

const ALL_UNITS: RateUnit[] = [
  'kg', 'yd', 'm', 'pc', 'gross', 'dz', 'cone', 'carton', '1000_stitches', 'percent',
];

export function RatesTable({
  initialRates,
}: {
  initialRates: RateCardRecord[];
}) {
  const [rates, setRates] = React.useState<RateCardRecord[]>(initialRates);
  const [search, setSearch] = React.useState('');
  const [catFilter, setCatFilter] = React.useState('all');
  const [garmentFilter, setGarmentFilter] = React.useState<'all' | 'knit' | 'woven'>('all');
  const [addOpen, setAddOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  // Add Rate form state
  const [newKey, setNewKey] = React.useState('');
  const [newCategory, setNewCategory] = React.useState<RateCategory>('Yarn');
  const [newName, setNewName] = React.useState('');
  const [newGarment, setNewGarment] = React.useState<'knit' | 'woven' | 'both'>('both');
  const [newUnit, setNewUnit] = React.useState<RateUnit>('kg');
  const [newPrice, setNewPrice] = React.useState('0.0000');
  const [newSupplier, setNewSupplier] = React.useState('');
  const [newNotes, setNewNotes] = React.useState('');

  const filtered = React.useMemo(() => {
    const activeCat = CATEGORY_FILTERS.find((c) => c.key === catFilter);
    const q = search.trim().toLowerCase();
    return rates.filter((r) => {
      if (activeCat?.categories && !activeCat.categories.includes(r.category)) {
        return false;
      }
      if (
        garmentFilter !== 'all' &&
        r.garmentType !== garmentFilter &&
        r.garmentType !== 'both'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.rateKey.toLowerCase().includes(q) ||
        r.itemName.toLowerCase().includes(q) ||
        (r.supplier ?? '').toLowerCase().includes(q)
      );
    });
  }, [rates, catFilter, garmentFilter, search]);

  const patchRow = async (
    id: string,
    patch: Record<string, unknown>,
  ): Promise<boolean> => {
    try {
      const updated = await apiFetch<RateCardRecord>(`/api/rates/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setRates((prev) => prev.map((r) => (r.id === id ? updated : r)));
      return true;
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to update rate',
      );
      return false;
    }
  };

  const handleAddRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const created = await apiFetch<RateCardRecord>('/api/rates', {
        method: 'POST',
        body: JSON.stringify({
          rateKey: newKey.trim().toLowerCase(),
          category: newCategory,
          itemName: newName.trim(),
          garmentType: newGarment,
          unit: newUnit,
          unitPrice: Number(newPrice),
          supplier: newSupplier.trim() || null,
          notes: newNotes.trim() || null,
          isActive: true,
        }),
      });
      setRates((prev) => [created, ...prev]);
      toast.success(`Added rate card "${created.rateKey}"`);
      setAddOpen(false);
      setNewKey('');
      setNewName('');
      setNewPrice('0.0000');
      setNewSupplier('');
      setNewNotes('');
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to create rate',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Snapshot Protection Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 px-4 py-3 text-xs text-[#334155]">
        <Info className="mt-0.5 size-4 shrink-0 text-[#4F46E5]" />
        <span>
          Changes apply to newly extracted styles and existing styles when{' '}
          <strong className="text-[#0F172A]">&ldquo;Refresh Rates&rdquo;</strong> is clicked — protecting historical FOB quotes. Click any cell to edit inline; press <code className="font-mono">Enter</code> to save or <code className="font-mono">Esc</code> to revert.
        </span>
      </div>

      {/* Controls Card */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="space-y-3 border-b border-[#E2E8F0] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-64">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#94A3B8]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search rate key, item, supplier…"
                  className="h-8 pl-8 text-xs"
                />
              </div>

              <div className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 text-xs font-medium">
                {(['all', 'knit', 'woven'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGarmentFilter(g)}
                    className={cn(
                      'h-full rounded-md px-2.5 capitalize transition-colors cursor-pointer',
                      garmentFilter === g
                        ? 'bg-white text-[#0F172A] shadow-2xs'
                        : 'text-[#64748B]',
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={() => setAddOpen(true)}
              className="h-8 bg-[#4F46E5] px-3 text-xs text-white hover:bg-[#4338CA]"
            >
              <Plus className="size-3.5" />
              Add Rate Item
            </Button>
          </div>

          {/* 13 Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_FILTERS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCatFilter(c.key)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer',
                  catFilter === c.key
                    ? 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]',
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Spreadsheet Table */}
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Rate Key</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="min-w-[240px]">Item Name</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead className="w-32 text-right">Unit Price (USD)</TableHead>
              <TableHead className="min-w-[180px]">Supplier</TableHead>
              <TableHead className="min-w-[170px]">Notes</TableHead>
              <TableHead className="text-center">Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((rate) => (
              <TableRow
                key={rate.id}
                className={cn('h-10', !rate.isActive && 'opacity-55')}
              >
                <TableCell className="font-mono text-[11.5px] text-[#475569] whitespace-nowrap">
                  {rate.rateKey}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#334155]">
                    {rate.category}
                  </span>
                </TableCell>
                <TableCell className="p-1">
                  <EditableCell
                    value={rate.itemName}
                    ariaLabel={`Item name for ${rate.rateKey}`}
                    onCommit={(val) => patchRow(rate.id, { itemName: val.trim() })}
                  />
                </TableCell>
                <TableCell className="font-mono text-[11.5px] text-[#64748B] whitespace-nowrap">
                  {rate.unit}
                </TableCell>
                <TableCell className="p-1">
                  <EditableCell
                    type="number"
                    align="right"
                    mono
                    value={rate.unitPrice}
                    displayValue={
                      rate.unit === 'percent'
                        ? `${rate.unitPrice.toFixed(2)}%`
                        : `$${rate.unitPrice.toFixed(4)}`
                    }
                    ariaLabel={`Unit price for ${rate.rateKey}`}
                    onCommit={(val) => {
                      const num = Number(val);
                      if (!Number.isFinite(num) || num < 0) {
                        toast.error('Unit price must be a non-negative number');
                        return Promise.resolve(false);
                      }
                      return patchRow(rate.id, { unitPrice: num });
                    }}
                  />
                </TableCell>
                <TableCell className="p-1">
                  <EditableCell
                    value={rate.supplier}
                    placeholder="Add supplier…"
                    ariaLabel={`Supplier for ${rate.rateKey}`}
                    onCommit={(val) =>
                      patchRow(rate.id, { supplier: val.trim() || null })
                    }
                  />
                </TableCell>
                <TableCell className="p-1">
                  <EditableCell
                    value={rate.notes}
                    placeholder="Add note…"
                    ariaLabel={`Notes for ${rate.rateKey}`}
                    onCommit={(val) =>
                      patchRow(rate.id, { notes: val.trim() || null })
                    }
                  />
                </TableCell>
                <TableCell className="text-center">
                  <Switch
                    checked={rate.isActive}
                    aria-label={`Toggle active status for ${rate.rateKey}`}
                    onCheckedChange={(checked) =>
                      void patchRow(rate.id, { isActive: checked })
                    }
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Add Rate Item Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Rate Card Item</DialogTitle>
            <DialogDescription>
              Create a new Bangladesh RMG benchmark rate key for future style snapshots.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddRate} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="rate-key">Rate Key (slug)</Label>
                <Input
                  id="rate-key"
                  required
                  placeholder="yarn_organic_26s"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <Select
                  value={newCategory}
                  onValueChange={(v) => setNewCategory(v as RateCategory)}
                >
                  <SelectTrigger size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALL_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="rate-name">Item Name</Label>
              <Input
                id="rate-name"
                required
                placeholder="26/1 Ne GOTS Organic Combed Cotton Yarn"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Garment</Label>
                <Select
                  value={newGarment}
                  onValueChange={(v) =>
                    setNewGarment(v as 'knit' | 'woven' | 'both')
                  }
                >
                  <SelectTrigger size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="both">Both</SelectItem>
                    <SelectItem value="knit">Knit</SelectItem>
                    <SelectItem value="woven">Woven</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Unit</Label>
                <Select
                  value={newUnit}
                  onValueChange={(v) => setNewUnit(v as RateUnit)}
                >
                  <SelectTrigger size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALL_UNITS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="rate-price">Unit Price (USD)</Label>
                <Input
                  id="rate-price"
                  type="number"
                  step="0.0001"
                  min="0"
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="rate-supplier">Supplier (optional)</Label>
                <Input
                  id="rate-supplier"
                  placeholder="Square Textiles PLC"
                  value={newSupplier}
                  onChange={(e) => setNewSupplier(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rate-notes">Notes (optional)</Label>
                <Input
                  id="rate-notes"
                  placeholder="FOB Gazipur"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Adding…' : 'Add Rate Item'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
