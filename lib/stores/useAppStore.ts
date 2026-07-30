'use client';

import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';
import { TABLES } from '@/lib/supabase/tables';
import type { Budget, LineItem, TaxEntry, BudgetWithDetails, LoadingState, StoreError } from '@/lib/types/domain';
import { budgetSchema, lineItemSchema, taxEntrySchema, createBudgetInputSchema } from '@/lib/schemas/domain';
import { DEFAULT_LINE_ITEMS, computeSectionTotals, computeTotals } from '@/lib/budget/businessLogic';
import type { CreateBudgetInput } from '@/lib/schemas/domain';

const supabase = createClient();

interface AppState {
  // Budget list
  budgets: Budget[];
  budgetsLoading: LoadingState;
  budgetsError: StoreError | null;

  // Active budget with details
  activeBudget: BudgetWithDetails | null;
  activeBudgetLoading: LoadingState;
  activeBudgetError: StoreError | null;

  // Actions
  fetchBudgets: () => Promise<void>;
  fetchBudget: (id: string) => Promise<void>;
  createBudget: (input: CreateBudgetInput) => Promise<Budget | null>;
  deleteBudget: (id: string) => Promise<void>;

  // Line items
  updateLineItem: (id: string, data: { budget_amount?: number; actual_amount?: number; name?: string; is_subtract?: boolean }) => Promise<void>;
  addLineItem: (budget_id: string, section: string, name: string, display_order: number) => Promise<void>;
  removeLineItem: (id: string) => Promise<void>;

  // Tax entries
  updateTaxEntry: (id: string, data: { label?: string; amount?: number }) => Promise<void>;
  addTaxEntry: (budget_id: string, label: string, amount: number) => Promise<void>;
  removeTaxEntry: (id: string) => Promise<void>;

  // Local optimistic updates
  setActiveBudgetLocally: (budget: BudgetWithDetails) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  budgets: [],
  budgetsLoading: 'idle',
  budgetsError: null,
  activeBudget: null,
  activeBudgetLoading: 'idle',
  activeBudgetError: null,

  fetchBudgets: async () => {
    set({ budgetsLoading: 'loading', budgetsError: null });
    try {
      const { data, error } = await supabase
        .from(TABLES.BUDGETS)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const parsed = data.map((d) => budgetSchema.parse(d));
      set({ budgets: parsed, budgetsLoading: 'success' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch budgets';
      set({ budgetsLoading: 'error', budgetsError: { message } });
    }
  },

  fetchBudget: async (id: string) => {
    set({ activeBudgetLoading: 'loading', activeBudgetError: null });
    try {
      const [budgetResult, itemsResult, taxResult] = await Promise.all([
        supabase.from(TABLES.BUDGETS).select('*').eq('id', id).single(),
        supabase.from(TABLES.LINE_ITEMS).select('*').eq('budget_id', id).order('display_order', { ascending: true }),
        supabase.from(TABLES.TAX_ENTRIES).select('*').eq('budget_id', id),
      ]);

      if (budgetResult.error) throw budgetResult.error;
      if (itemsResult.error) throw itemsResult.error;
      if (taxResult.error) throw taxResult.error;

      const budget = budgetSchema.parse(budgetResult.data);
      const line_items = itemsResult.data.map((d) => lineItemSchema.parse(d));
      const tax_entries = taxResult.data.map((d) => taxEntrySchema.parse(d));

      set({
        activeBudget: { ...budget, line_items, tax_entries },
        activeBudgetLoading: 'success',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch budget';
      set({ activeBudgetLoading: 'error', activeBudgetError: { message } });
    }
  },

  createBudget: async (input: CreateBudgetInput) => {
    try {
      const parsed = createBudgetInputSchema.parse(input);
      const { data: budget, error } = await supabase
        .from(TABLES.BUDGETS)
        .insert({ name: parsed.name, type: parsed.type, period_label: parsed.period_label })
        .select()
        .single();

      if (error) throw error;
      const newBudget = budgetSchema.parse(budget);

      // Create default line items
      const defaults = DEFAULT_LINE_ITEMS[parsed.type] || [];
      const lineItemsToInsert = defaults.map((item) => ({
        budget_id: newBudget.id,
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
        .insert({ budget_id: newBudget.id, label: 'Income Tax Expense', amount: 0 });
      if (taxError) throw taxError;

      // Refresh list
      await get().fetchBudgets();
      return newBudget;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create budget';
      set({ budgetsError: { message } });
      return null;
    }
  },

  deleteBudget: async (id: string) => {
    try {
      const { error } = await supabase.from(TABLES.BUDGETS).delete().eq('id', id);
      if (error) throw error;
      await get().fetchBudgets();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete budget';
      set({ budgetsError: { message } });
    }
  },

  updateLineItem: async (id: string, data) => {
    try {
      const updateData: Record<string, unknown> = {};
      if (data.budget_amount !== undefined) updateData.budget_amount = data.budget_amount;
      if (data.actual_amount !== undefined) updateData.actual_amount = data.actual_amount;
      if (data.name !== undefined) updateData.name = data.name;
      if (data.is_subtract !== undefined) updateData.is_subtract = data.is_subtract;

      const { error } = await supabase.from(TABLES.LINE_ITEMS).update(updateData).eq('id', id);
      if (error) throw error;

      // Refresh active budget if it matches
      const active = get().activeBudget;
      if (active) {
        await get().fetchBudget(active.id);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update line item';
      set({ activeBudgetError: { message } });
    }
  },

  addLineItem: async (budget_id: string, section: string, name: string, display_order: number) => {
    try {
      const { error } = await supabase.from(TABLES.LINE_ITEMS).insert({
        budget_id,
        section,
        name,
        display_order,
        budget_amount: 0,
        actual_amount: 0,
        is_subtract: false,
      });
      if (error) throw error;
      await get().fetchBudget(budget_id);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to add line item';
      set({ activeBudgetError: { message } });
    }
  },

  removeLineItem: async (id: string) => {
    try {
      const active = get().activeBudget;
      const { error } = await supabase.from(TABLES.LINE_ITEMS).delete().eq('id', id);
      if (error) throw error;
      if (active) {
        await get().fetchBudget(active.id);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to remove line item';
      set({ activeBudgetError: { message } });
    }
  },

  updateTaxEntry: async (id: string, data) => {
    try {
      const updateData: Record<string, unknown> = {};
      if (data.label !== undefined) updateData.label = data.label;
      if (data.amount !== undefined) updateData.amount = data.amount;

      const { error } = await supabase.from(TABLES.TAX_ENTRIES).update(updateData).eq('id', id);
      if (error) throw error;

      const active = get().activeBudget;
      if (active) {
        await get().fetchBudget(active.id);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update tax entry';
      set({ activeBudgetError: { message } });
    }
  },

  addTaxEntry: async (budget_id: string, label: string, amount: number) => {
    try {
      const { error } = await supabase.from(TABLES.TAX_ENTRIES).insert({
        budget_id,
        label,
        amount,
      });
      if (error) throw error;
      await get().fetchBudget(budget_id);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to add tax entry';
      set({ activeBudgetError: { message } });
    }
  },

  removeTaxEntry: async (id: string) => {
    try {
      const active = get().activeBudget;
      const { error } = await supabase.from(TABLES.TAX_ENTRIES).delete().eq('id', id);
      if (error) throw error;
      if (active) {
        await get().fetchBudget(active.id);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to remove tax entry';
      set({ activeBudgetError: { message } });
    }
  },

  setActiveBudgetLocally: (budget) => {
    set({ activeBudget: budget });
  },
}));