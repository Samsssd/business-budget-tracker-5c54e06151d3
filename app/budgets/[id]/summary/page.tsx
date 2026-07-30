'use client';

import { useEffect, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Edit3 } from 'lucide-react';
import { useAppStore } from '@/lib/stores/useAppStore';
import { FeedbackState } from '@/components/FeedbackState';
import { computeSectionTotals, computeTotals, difference } from '@/lib/budget/businessLogic';

export default function BudgetSummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { activeBudget, activeBudgetLoading, activeBudgetError, fetchBudget } = useAppStore();

  useEffect(() => {
    fetchBudget(id);
  }, [id, fetchBudget]);

  const handleExportCSV = () => {
    if (!activeBudget) return;

    const totals = computeSectionTotals(activeBudget.line_items);
    const computed = computeTotals(totals, activeBudget.type, activeBudget.tax_entries);

    const rows: string[] = [];
    rows.push('Section,Line Item,Actual,Budget,Difference');

    const sections: Array<{ label: string; key: string }> = [
      { label: 'Operating Income', key: 'operating_income' },
      { label: 'Non-Operating Income', key: 'non_operating_income' },
    ];
    if (activeBudget.type === 'goods') {
      sections.push({ label: 'Cost of Goods Sold', key: 'cogs' });
    }
    sections.push(
      { label: 'Operating Expenses', key: 'operating_expenses' },
      { label: 'Non-Recurring Expenses', key: 'non_recurring_expenses' },
    );

    for (const section of sections) {
      const items = activeBudget.line_items.filter((li) => li.section === section.key);
      const sorted = [...items].sort((a, b) => a.display_order - b.display_order);
      for (const item of sorted) {
        const diff = item.actual_amount - item.budget_amount;
        rows.push(`${section.label},${item.name},${item.actual_amount},${item.budget_amount},${diff}`);
      }
    }

    // Summary totals
    rows.push('');
    rows.push('Summary,,Actual,Budget,Difference');
    rows.push(`Total Income,,${computed.total_income.actual},${computed.total_income.budget},${computed.total_income.actual - computed.total_income.budget}`);
    if (computed.gross_profit) {
      rows.push(`Gross Profit,,${computed.gross_profit.actual},${computed.gross_profit.budget},${computed.gross_profit.actual - computed.gross_profit.budget}`);
    }
    rows.push(`Total Expenses,,${computed.total_expenses.actual},${computed.total_expenses.budget},${computed.total_expenses.actual - computed.total_expenses.budget}`);
    rows.push(`Net Income Before Taxes,,${computed.net_income_before_taxes.actual},${computed.net_income_before_taxes.budget},${computed.net_income_before_taxes.actual - computed.net_income_before_taxes.budget}`);
    rows.push(`Income Tax Expense,,${computed.income_tax_expense.actual},${computed.income_tax_expense.budget},${computed.income_tax_expense.actual - computed.income_tax_expense.budget}`);
    rows.push(`Net Income,,${computed.net_income.actual},${computed.net_income.budget},${computed.net_income.actual - computed.net_income.budget}`);

    const csv = rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeBudget.name.replace(/\s+/g, '_')}_summary.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
              {activeBudget?.name || 'Budget Summary'}
            </h1>
            {activeBudget && (
              <p className="text-sm text-zinc-500">
                {activeBudget.type === 'services' ? 'Services' : 'Goods'} &middot; {activeBudget.period_label}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <Link
            href={id ? `/budgets/${id}/edit` : '#'}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            <Edit3 className="h-4 w-4" />
            Edit Budget
          </Link>
        </div>
      </div>

      <FeedbackState
        state={activeBudgetLoading === 'loading' ? 'loading' : activeBudgetLoading === 'error' ? 'error' : 'success'}
        errorMessage={activeBudgetError?.message || 'Failed to load budget summary'}
        onRetry={() => fetchBudget(id)}
        loadingMessage="Loading summary..."
      >
        {activeBudget && <SummaryReport budget={activeBudget} />}
      </FeedbackState>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────

function fmt(num: number): string {
  if (num === 0) return '—';
  const formatted = Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return num < 0 ? `(${formatted})` : formatted;
}

function VarianceBadge({ budget, actual }: { budget: number; actual: number }) {
  const diff = actual - budget;
  if (diff === 0) return <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">On Track</span>;
  const isFavorable = diff > 0;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
        isFavorable ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
      }`}
    >
      {isFavorable ? '+' : ''}{fmt(diff)} variance
    </span>
  );
}

function SummaryReport({ budget }: { budget: NonNullable<ReturnType<typeof useAppStore.getState>['activeBudget']> }) {
  const totals = computeSectionTotals(budget.line_items);
  const computed = computeTotals(totals, budget.type, budget.tax_entries);

  const sections = [
    { label: 'Operating Income', total: totals.operating_income, items: budget.line_items.filter((li) => li.section === 'operating_income') },
    { label: 'Non-Operating Income', total: totals.non_operating_income, items: budget.line_items.filter((li) => li.section === 'non_operating_income') },
  ];

  if (budget.type === 'goods') {
    sections.push({ label: 'Cost of Goods Sold', total: totals.cogs, items: budget.line_items.filter((li) => li.section === 'cogs') });
  }

  sections.push(
    { label: 'Operating Expenses', total: totals.operating_expenses, items: budget.line_items.filter((li) => li.section === 'operating_expenses') },
    { label: 'Non-Recurring Expenses', total: totals.non_recurring_expenses, items: budget.line_items.filter((li) => li.section === 'non_recurring_expenses') },
  );

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="Total Income"
          actual={computed.total_income.actual}
          budget={computed.total_income.budget}
          favorable={computed.total_income.actual >= computed.total_income.budget}
        />
        {computed.gross_profit && (
          <SummaryCard
            title="Gross Profit"
            actual={computed.gross_profit.actual}
            budget={computed.gross_profit.budget}
            favorable={computed.gross_profit.actual >= computed.gross_profit.budget}
          />
        )}
        <SummaryCard
          title="Total Expenses"
          actual={computed.total_expenses.actual}
          budget={computed.total_expenses.budget}
          favorable={computed.total_expenses.actual <= computed.total_expenses.budget}
        />
        <SummaryCard
          title="Net Income Before Taxes"
          actual={computed.net_income_before_taxes.actual}
          budget={computed.net_income_before_taxes.budget}
          favorable={computed.net_income_before_taxes.actual >= computed.net_income_before_taxes.budget}
        />
        <SummaryCard
          title="Net Income"
          actual={computed.net_income.actual}
          budget={computed.net_income.budget}
          favorable={computed.net_income.actual >= computed.net_income.budget}
        />
      </div>

      {/* Detailed section tables */}
      {sections.map((section) => {
        const sorted = [...section.items].sort((a, b) => a.display_order - b.display_order);
        return (
          <div key={section.label} className="rounded-lg border border-zinc-200 bg-white">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3">
              <h3 className="text-sm font-semibold text-zinc-700">{section.label}</h3>
              <VarianceBadge budget={section.total.budget} actual={section.total.actual} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-100 text-xs text-zinc-500">
                    <th className="px-5 py-2 text-left font-medium">Line Item</th>
                    <th className="px-3 py-2 text-right font-medium">Actual</th>
                    <th className="px-3 py-2 text-right font-medium">Budget</th>
                    <th className="px-3 py-2 text-right font-medium">Difference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50">
                  {sorted.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-2 text-zinc-700">
                        {item.is_subtract && <span className="text-xs text-zinc-400">(−) </span>}
                        {item.name}
                      </td>
                      <td className="px-3 py-2 text-right text-zinc-900">{fmt(item.actual_amount)}</td>
                      <td className="px-3 py-2 text-right text-zinc-900">{fmt(item.budget_amount)}</td>
                      <td className="px-3 py-2 text-right font-medium">
                        {item.actual_amount - item.budget_amount === 0 ? (
                          <span className="text-zinc-300">—</span>
                        ) : (
                          <span className={item.actual_amount - item.budget_amount < 0 ? 'text-red-600' : 'text-green-600'}>
                            {fmt(item.actual_amount - item.budget_amount)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-zinc-200 bg-zinc-50 font-medium">
                    <td className="px-5 py-2 text-sm text-zinc-800">{section.label} Total</td>
                    <td className="px-3 py-2 text-right text-zinc-900">{fmt(section.total.actual)}</td>
                    <td className="px-3 py-2 text-right text-zinc-900">{fmt(section.total.budget)}</td>
                    <td className="px-3 py-2 text-right">
                      {section.total.actual - section.total.budget === 0 ? (
                        <span className="text-zinc-300">—</span>
                      ) : (
                        <span className={section.total.actual - section.total.budget < 0 ? 'text-red-600' : 'text-green-600'}>
                          {fmt(section.total.actual - section.total.budget)}
                        </span>
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        );
      })}

      {/* Tax entries */}
      <div className="rounded-lg border border-zinc-200 bg-white">
        <div className="border-b border-zinc-100 px-5 py-3">
          <h3 className="text-sm font-semibold text-zinc-700">Income Tax Expense</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 text-xs text-zinc-500">
                <th className="px-5 py-2 text-left font-medium">Label</th>
                <th className="px-3 py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {budget.tax_entries.map((tax) => (
                <tr key={tax.id}>
                  <td className="px-5 py-2 text-zinc-700">{tax.label}</td>
                  <td className="px-3 py-2 text-right text-zinc-900">{fmt(tax.amount)}</td>
                </tr>
              ))}
              {budget.tax_entries.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-5 py-4 text-center text-sm text-zinc-400">No tax entries.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Final totals */}
      <div className="rounded-lg border-2 border-zinc-300 bg-white">
        <div className="border-b border-zinc-200 px-5 py-3">
          <h3 className="text-sm font-semibold text-zinc-800">Final Summary</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-xs text-zinc-500">
                <th className="px-5 py-2 text-left font-medium">Metric</th>
                <th className="px-3 py-2 text-right font-medium">Actual</th>
                <th className="px-3 py-2 text-right font-medium">Budget</th>
                <th className="px-3 py-2 text-right font-medium">Difference</th>
                <th className="px-3 py-2 text-right font-medium">Variance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              <FinalRow label="Total Income" values={computed.total_income} />
              {computed.gross_profit && <FinalRow label="Gross Profit" values={computed.gross_profit} />}
              <FinalRow label="Total Expenses" values={computed.total_expenses} />
              <FinalRow label="Net Income Before Taxes" values={computed.net_income_before_taxes} bold />
              <FinalRow label="Income Tax Expense" values={computed.income_tax_expense} />
              <FinalRow label="Net Income" values={computed.net_income} bold />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  actual,
  budget,
  favorable,
}: {
  title: string;
  actual: number;
  budget: number;
  favorable: boolean;
}) {
  const diff = actual - budget;
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{title}</p>
      <p className="mt-1 text-xl font-semibold text-zinc-900">{fmt(actual)}</p>
      <div className="mt-1 flex items-center gap-2 text-xs">
        <span className="text-zinc-400">Budget: {fmt(budget)}</span>
        <span className={diff === 0 ? 'text-zinc-300' : favorable ? 'text-green-600' : 'text-red-600'}>
          {diff === 0 ? '—' : `${diff > 0 ? '+' : ''}${fmt(diff)}`}
        </span>
      </div>
    </div>
  );
}

function FinalRow({
  label,
  values,
  bold = false,
}: {
  label: string;
  values: { budget: number; actual: number };
  bold?: boolean;
}) {
  const diff = values.actual - values.budget;
  const variancePct = values.budget !== 0 ? ((diff / Math.abs(values.budget)) * 100) : 0;

  return (
    <tr className={bold ? 'font-semibold' : ''}>
      <td className="px-5 py-2.5 text-zinc-800">{label}</td>
      <td className="px-3 py-2.5 text-right text-zinc-900">{fmt(values.actual)}</td>
      <td className="px-3 py-2.5 text-right text-zinc-900">{fmt(values.budget)}</td>
      <td className="px-3 py-2.5 text-right">
        {diff === 0 ? (
          <span className="text-zinc-300">—</span>
        ) : (
          <span className={diff < 0 ? 'text-red-600' : 'text-green-600'}>
            {diff > 0 ? '+' : ''}{fmt(diff)}
          </span>
        )}
      </td>
      <td className="px-3 py-2.5 text-right">
        {diff === 0 ? (
          <span className="text-zinc-300">—</span>
        ) : (
          <span className={`text-xs ${diff < 0 ? 'text-red-600' : 'text-green-600'}`}>
            {variancePct > 0 ? '+' : ''}{variancePct.toFixed(1)}%
          </span>
        )}
      </td>
    </tr>
  );
}