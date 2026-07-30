'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, Save, FileText } from 'lucide-react';
import { useAppStore } from '@/lib/stores/useAppStore';
import { FeedbackState } from '@/components/FeedbackState';
import { computeSectionTotals, computeTotals, difference } from '@/lib/budget/businessLogic';

export default function BudgetEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const {
    activeBudget,
    activeBudgetLoading,
    activeBudgetError,
    fetchBudget,
    updateLineItem,
    addLineItem,
    removeLineItem,
    updateTaxEntry,
    addTaxEntry,
    removeTaxEntry,
  } = useAppStore();

  const [newLineName, setNewLineName] = useState('');
  const [newLineSection, setNewLineSection] = useState<string>('operating_expenses');
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchBudget(id);
  }, [id, fetchBudget]);

  const handleAmountChange = async (lineItemId: string, field: 'budget_amount' | 'actual_amount', value: string) => {
    const numValue = value === '' ? 0 : parseFloat(value);
    if (isNaN(numValue)) return;
    setSaving((prev) => ({ ...prev, [lineItemId]: true }));
    await updateLineItem(lineItemId, { [field]: numValue });
    setSaving((prev) => ({ ...prev, [lineItemId]: false }));
  };

  const handleTaxChange = async (taxId: string, value: string) => {
    const numValue = value === '' ? 0 : parseFloat(value);
    if (isNaN(numValue)) return;
    await updateTaxEntry(taxId, { amount: numValue });
  };

  const handleAddLineItem = async () => {
    if (!newLineName.trim() || !activeBudget) return;
    const maxOrder = activeBudget.line_items
      .filter((li) => li.section === newLineSection)
      .reduce((max, li) => Math.max(max, li.display_order), -1);
    await addLineItem(activeBudget.id, newLineSection, newLineName.trim(), maxOrder + 1);
    setNewLineName('');
  };

  const handleRemoveLineItem = async (lineItemId: string) => {
    await removeLineItem(lineItemId);
  };

  const handleAddTaxRow = async () => {
    if (!activeBudget) return;
    await addTaxEntry(activeBudget.id, 'Additional Tax', 0);
  };

  if (!activeBudget && activeBudgetLoading === 'success') {
    return <FeedbackState state="empty" emptyTitle="Budget not found" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/budgets"
            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold text-zinc-900">
              {activeBudget?.name || 'Budget Editor'}
            </h1>
            {activeBudget && (
              <p className="text-sm text-zinc-500">
                {activeBudget.type === 'services' ? 'Services' : 'Goods'} &middot; {activeBudget.period_label}
              </p>
            )}
          </div>
        </div>
        <Link
          href={id ? `/budgets/${id}/summary` : '#'}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          <FileText className="h-4 w-4" />
          View Summary
        </Link>
      </div>

      <FeedbackState
        state={activeBudgetLoading === 'loading' ? 'loading' : activeBudgetLoading === 'error' ? 'error' : 'success'}
        errorMessage={activeBudgetError?.message || 'Failed to load budget'}
        onRetry={() => fetchBudget(id)}
        loadingMessage="Loading budget..."
      >
        {activeBudget && (
          <>
            {/* Income section: Operating Income */}
            <BudgetSection
              title="Operating Income"
              items={activeBudget.line_items.filter((li) => li.section === 'operating_income')}
              onAmountChange={handleAmountChange}
              onRemove={handleRemoveLineItem}
              saving={saving}
            />

            {/* Income section: Non-Operating Income */}
            <BudgetSection
              title="Non-Operating Income"
              items={activeBudget.line_items.filter((li) => li.section === 'non_operating_income')}
              onAmountChange={handleAmountChange}
              onRemove={handleRemoveLineItem}
              saving={saving}
            />

            {/* COGS section (Goods only) */}
            {activeBudget.type === 'goods' && (
              <>
                <BudgetSection
                  title="Cost of Goods Sold"
                  items={activeBudget.line_items.filter((li) => li.section === 'cogs')}
                  onAmountChange={handleAmountChange}
                  onRemove={handleRemoveLineItem}
                  saving={saving}
                  isSubtract
                />
              </>
            )}

            {/* Expenses section: Operating Expenses */}
            <BudgetSection
              title="Operating Expenses"
              items={activeBudget.line_items.filter((li) => li.section === 'operating_expenses')}
              onAmountChange={handleAmountChange}
              onRemove={handleRemoveLineItem}
              saving={saving}
            />

            {/* Expenses section: Non-Recurring Expenses */}
            <BudgetSection
              title="Non-Recurring Expenses"
              items={activeBudget.line_items.filter((li) => li.section === 'non_recurring_expenses')}
              onAmountChange={handleAmountChange}
              onRemove={handleRemoveLineItem}
              saving={saving}
            />

            {/* Tax Entries */}
            <div className="rounded-lg border border-zinc-200 bg-white">
              <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3">
                <h3 className="text-sm font-semibold text-zinc-700">Income Tax Expense</h3>
                <button
                  onClick={handleAddTaxRow}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <Plus className="h-3 w-3" />
                  Add Tax Entry
                </button>
              </div>
              <div className="divide-y divide-zinc-50">
                {activeBudget.tax_entries.map((tax) => (
                  <div key={tax.id} className="flex items-center gap-3 px-5 py-2.5">
                    <span className="flex-1 text-sm text-zinc-700">{tax.label}</span>
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-zinc-400">Amount</label>
                      <input
                        type="number"
                        step="0.01"
                        defaultValue={tax.amount}
                        onBlur={(e) => handleTaxChange(tax.id, e.target.value)}
                        className="w-28 rounded-md border border-zinc-300 px-2.5 py-1 text-right text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <button
                      onClick={() => removeTaxEntry(tax.id)}
                      className="rounded p-1 text-zinc-400 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {activeBudget.tax_entries.length === 0 && (
                  <p className="px-5 py-4 text-sm text-zinc-400">No tax entries yet.</p>
                )}
              </div>
            </div>

            {/* Summary Computed Totals */}
            <ComputedTotalsSection budget={activeBudget} />

            {/* Add new line item */}
            <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Add Line Item</h4>
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs text-zinc-500">Name</label>
                  <input
                    type="text"
                    value={newLineName}
                    onChange={(e) => setNewLineName(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Line item name"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500">Section</label>
                  <select
                    value={newLineSection}
                    onChange={(e) => setNewLineSection(e.target.value)}
                    className="mt-1 block rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="operating_income">Operating Income</option>
                    <option value="non_operating_income">Non-Operating Income</option>
                    {activeBudget?.type === 'goods' && <option value="cogs">COGS</option>}
                    <option value="operating_expenses">Operating Expenses</option>
                    <option value="non_recurring_expenses">Non-Recurring Expenses</option>
                  </select>
                </div>
                <button
                  onClick={handleAddLineItem}
                  disabled={!newLineName.trim()}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          </>
        )}
      </FeedbackState>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────

function fmt(num: number): string {
  if (num === 0) return '—';
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function DiffCell({ budget, actual }: { budget: number; actual: number }) {
  const diff = actual - budget;
  if (diff === 0) return <span className="text-zinc-300">—</span>;
  const isNegative = diff < 0;
  return (
    <span className={isNegative ? 'text-red-600' : 'text-green-600'}>
      {isNegative ? `(${fmt(Math.abs(diff))})` : fmt(diff)}
    </span>
  );
}

function BudgetSection({
  title,
  items,
  onAmountChange,
  onRemove,
  saving,
  isSubtract = false,
}: {
  title: string;
  items: Array<{ id: string; name: string; budget_amount: number; actual_amount: number; is_subtract: boolean; display_order: number; section: string }>;
  onAmountChange: (id: string, field: 'budget_amount' | 'actual_amount', value: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  saving: Record<string, boolean>;
  isSubtract?: boolean;
}) {
  const sortedItems = [...items].sort((a, b) => a.display_order - b.display_order);
  const totalBudget = sortedItems.reduce((s, i) => s + (i.is_subtract ? -i.budget_amount : i.budget_amount), 0);
  const totalActual = sortedItems.reduce((s, i) => s + (i.is_subtract ? -i.actual_amount : i.actual_amount), 0);

  return (
    <div className="rounded-lg border border-zinc-200 bg-white">
      <div className="border-b border-zinc-100 px-5 py-3">
        <h3 className="text-sm font-semibold text-zinc-700">
          {title}
          {isSubtract && <span className="ml-2 text-xs font-normal text-zinc-400">(inventory deduction)</span>}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 text-xs text-zinc-500">
              <th className="px-5 py-2 text-left font-medium">Line Item</th>
              <th className="px-3 py-2 text-right font-medium">Actual</th>
              <th className="px-3 py-2 text-right font-medium">Budget</th>
              <th className="px-3 py-2 text-right font-medium">Difference</th>
              <th className="w-10 px-2 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-50">
            {sortedItems.map((item) => (
              <tr key={item.id} className="group hover:bg-zinc-50/50">
                <td className="px-5 py-2 text-zinc-700">
                  <span className="text-xs text-zinc-400">{item.is_subtract ? '(−) ' : ''}</span>
                  {item.name}
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    step="0.01"
                    defaultValue={item.actual_amount}
                    onBlur={(e) => onAmountChange(item.id, 'actual_amount', e.target.value)}
                    className="w-full rounded border border-transparent bg-transparent px-2 py-1 text-right text-sm text-zinc-900 hover:border-zinc-300 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    step="0.01"
                    defaultValue={item.budget_amount}
                    onBlur={(e) => onAmountChange(item.id, 'budget_amount', e.target.value)}
                    className="w-full rounded border border-transparent bg-transparent px-2 py-1 text-right text-sm text-zinc-900 hover:border-zinc-300 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </td>
                <td className="px-3 py-2 text-right text-sm font-medium">
                  {saving[item.id] ? (
                    <span className="text-zinc-300">...</span>
                  ) : (
                    <DiffCell budget={item.budget_amount} actual={item.actual_amount} />
                  )}
                </td>
                <td className="px-2 py-2">
                  <button
                    onClick={() => onRemove(item.id)}
                    className="rounded p-1 text-zinc-300 opacity-0 transition-opacity hover:text-red-500 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-zinc-200 bg-zinc-50 font-medium">
              <td className="px-5 py-2 text-sm text-zinc-800">
                {title} Subtotal
                {isSubtract && sortedItems.some((i) => i.is_subtract) && (
                  <span className="ml-1 text-xs text-zinc-400">(components − ending inventory)</span>
                )}
              </td>
              <td className="px-3 py-2 text-right text-sm text-zinc-900">{fmt(totalActual)}</td>
              <td className="px-3 py-2 text-right text-sm text-zinc-900">{fmt(totalBudget)}</td>
              <td className="px-3 py-2 text-right text-sm">
                <DiffCell budget={totalBudget} actual={totalActual} />
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function ComputedTotalsSection({ budget }: { budget: NonNullable<ReturnType<typeof useAppStore.getState>['activeBudget']> }) {
  const totals = computeSectionTotals(budget.line_items);
  const computed = computeTotals(totals, budget.type, budget.tax_entries);

  return (
    <div className="rounded-lg border border-zinc-200 bg-white">
      <div className="border-b border-zinc-100 px-5 py-3">
        <h3 className="text-sm font-semibold text-zinc-700">Summary Computed Totals</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 text-xs text-zinc-500">
              <th className="px-5 py-2 text-left font-medium">Metric</th>
              <th className="px-3 py-2 text-right font-medium">Actual</th>
              <th className="px-3 py-2 text-right font-medium">Budget</th>
              <th className="px-3 py-2 text-right font-medium">Difference</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-50">
            <SummaryRow label="Operating Income" values={totals.operating_income} />
            <SummaryRow label="Non-Operating Income" values={totals.non_operating_income} />
            {computed.gross_profit && (
              <SummaryRow label="Gross Profit" values={computed.gross_profit} bold />
            )}
            <SummaryRow label="Total Income" values={computed.total_income} bold />
            <SummaryRow label="Operating Expenses" values={totals.operating_expenses} />
            <SummaryRow label="Non-Recurring Expenses" values={totals.non_recurring_expenses} />
            <SummaryRow label="Total Expenses" values={computed.total_expenses} bold />
            <SummaryRow label="Net Income Before Taxes" values={computed.net_income_before_taxes} bold />
            <SummaryRow label="Income Tax Expense" values={computed.income_tax_expense} />
            <SummaryRow label="Net Income" values={computed.net_income} bold doubleBorder />
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  values,
  bold = false,
  doubleBorder = false,
}: {
  label: string;
  values: { budget: number; actual: number };
  bold?: boolean;
  doubleBorder?: boolean;
}) {
  return (
    <tr className={`${bold ? 'font-semibold' : ''} ${doubleBorder ? 'border-t-2 border-zinc-400' : ''}`}>
      <td className="px-5 py-2 text-zinc-700">{label}</td>
      <td className="px-3 py-2 text-right">{fmt(values.actual)}</td>
      <td className="px-3 py-2 text-right">{fmt(values.budget)}</td>
      <td className="px-3 py-2 text-right">
        <DiffCell budget={values.budget} actual={values.actual} />
      </td>
    </tr>
  );
}