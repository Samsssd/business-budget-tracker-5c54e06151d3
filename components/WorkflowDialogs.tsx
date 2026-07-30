'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { TABLES } from '@/lib/supabase/tables';

interface CreateBudgetDialogProps {
  open: boolean;
  onClose: () => void;
}

export function CreateBudgetDialog({ open, onClose }: CreateBudgetDialogProps) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [periodLabel, setPeriodLabel] = useState('');
  const [type, setType] = useState<'services' | 'goods'>('services');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !periodLabel.trim()) return;

    setSubmitting(true);
    try {
      const supabase = createClient();

      const { data: budget, error } = await supabase
        .from(TABLES.BUDGETS)
        .insert({ name: name.trim(), type, period_label: periodLabel.trim() })
        .select()
        .single();

      if (error) throw error;

      // Default line items based on type
      const defaults = type === 'services'
        ? [
            { section: 'operating_income', name: 'Category 1', display_order: 0, is_subtract: false },
            { section: 'operating_income', name: 'Category 2', display_order: 1, is_subtract: false },
            { section: 'operating_income', name: 'Category 3', display_order: 2, is_subtract: false },
            { section: 'operating_income', name: 'Category 4', display_order: 3, is_subtract: false },
            { section: 'operating_income', name: 'Other Income', display_order: 4, is_subtract: false },
            { section: 'non_operating_income', name: 'Interest Income', display_order: 0, is_subtract: false },
            { section: 'non_operating_income', name: 'Other Non-Operating', display_order: 1, is_subtract: false },
            { section: 'operating_expenses', name: 'Advertising & Marketing', display_order: 0, is_subtract: false },
            { section: 'operating_expenses', name: 'Insurance', display_order: 1, is_subtract: false },
            { section: 'operating_expenses', name: 'Payroll', display_order: 2, is_subtract: false },
            { section: 'operating_expenses', name: 'Rent', display_order: 3, is_subtract: false },
            { section: 'operating_expenses', name: 'Other Expenses', display_order: 4, is_subtract: false },
            { section: 'non_recurring_expenses', name: 'Other Non-Recurring', display_order: 0, is_subtract: false },
          ]
        : [
            { section: 'operating_income', name: 'Q1 Sales', display_order: 0, is_subtract: false },
            { section: 'operating_income', name: 'Q2 Sales', display_order: 1, is_subtract: false },
            { section: 'operating_income', name: 'Q3 Sales', display_order: 2, is_subtract: false },
            { section: 'operating_income', name: 'Q4 Sales', display_order: 3, is_subtract: false },
            { section: 'operating_income', name: 'Other Sales', display_order: 4, is_subtract: false },
            { section: 'cogs', name: 'Beginning Inventory', display_order: 0, is_subtract: false },
            { section: 'cogs', name: 'Goods Purchased/Manufactured', display_order: 1, is_subtract: false },
            { section: 'cogs', name: 'Shipping Charges', display_order: 2, is_subtract: false },
            { section: 'cogs', name: 'Labor', display_order: 3, is_subtract: false },
            { section: 'cogs', name: 'Other COGS', display_order: 4, is_subtract: false },
            { section: 'cogs', name: 'Ending Inventory', display_order: 5, is_subtract: true },
            { section: 'non_operating_income', name: 'Interest Income', display_order: 0, is_subtract: false },
            { section: 'non_operating_income', name: 'Rental Income', display_order: 1, is_subtract: false },
            { section: 'non_operating_income', name: 'Other Non-Operating', display_order: 2, is_subtract: false },
            { section: 'operating_expenses', name: 'Advertising & Marketing', display_order: 0, is_subtract: false },
            { section: 'operating_expenses', name: 'Insurance', display_order: 1, is_subtract: false },
            { section: 'operating_expenses', name: 'Payroll', display_order: 2, is_subtract: false },
            { section: 'operating_expenses', name: 'Rent', display_order: 3, is_subtract: false },
            { section: 'operating_expenses', name: 'Other Expenses', display_order: 4, is_subtract: false },
            { section: 'non_recurring_expenses', name: 'Other Non-Recurring', display_order: 0, is_subtract: false },
          ];

      const lineItemsToInsert = defaults.map((item) => ({
        budget_id: budget.id,
        section: item.section,
        name: item.name,
        display_order: item.display_order,
        budget_amount: 0,
        actual_amount: 0,
        is_subtract: item.is_subtract,
      }));

      const { error: liError } = await supabase.from(TABLES.LINE_ITEMS).insert(lineItemsToInsert);
      if (liError) throw liError;

      // Create default tax entry
      const { error: taxError } = await supabase
        .from(TABLES.TAX_ENTRIES)
        .insert({ budget_id: budget.id, label: 'Income Tax Expense', amount: 0 });
      if (taxError) throw taxError;

      onClose();
      router.push(`/budgets/${budget.id}/edit`);
      router.refresh();
    } catch (err) {
      console.error('Failed to create budget', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900">Create New Budget</h2>
          <button onClick={onClose} className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-zinc-700">
              Budget Name / Company Name
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="e.g., Acme Corp 2026 Budget"
            />
          </div>
          <div>
            <label htmlFor="period" className="block text-sm font-medium text-zinc-700">
              Period Label
            </label>
            <input
              id="period"
              type="text"
              value={periodLabel}
              onChange={(e) => setPeriodLabel(e.target.value)}
              required
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="e.g., Annual 2026"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700">Business Model</label>
            <div className="mt-2 flex gap-3">
              <label
                className={`flex flex-1 cursor-pointer items-center justify-center rounded-md border px-4 py-3 text-sm font-medium transition-colors ${
                  type === 'services'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                <input
                  type="radio"
                  name="type"
                  value="services"
                  checked={type === 'services'}
                  onChange={() => setType('services')}
                  className="sr-only"
                />
                Services
              </label>
              <label
                className={`flex flex-1 cursor-pointer items-center justify-center rounded-md border px-4 py-3 text-sm font-medium transition-colors ${
                  type === 'goods'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                <input
                  type="radio"
                  name="type"
                  value="goods"
                  checked={type === 'goods'}
                  onChange={() => setType('goods')}
                  className="sr-only"
                />
                Goods
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !name.trim() || !periodLabel.trim()}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteBudgetDialogProps {
  open: boolean;
  onClose: () => void;
  budgetName: string;
  budgetId: string;
}

export function DeleteBudgetDialog({ open, onClose, budgetName, budgetId }: DeleteBudgetDialogProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from(TABLES.BUDGETS).delete().eq('id', budgetId);
      if (error) throw error;
      onClose();
      router.refresh();
    } catch (err) {
      console.error('Failed to delete budget', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-zinc-900">Delete Budget</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Are you sure you want to delete <strong>{budgetName}</strong>? This action cannot be undone. All associated line
          items and tax entries will also be removed.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={submitting}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}