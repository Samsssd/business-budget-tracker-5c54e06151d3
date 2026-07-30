'use server';

import { createClient } from '@/lib/supabase/server';
import { TABLES } from '@/lib/supabase/tables';
import {
  createBudgetInputSchema,
  updateLineItemInputSchema,
  createLineItemInputSchema,
  updateTaxEntryInputSchema,
  createTaxEntryInputSchema,
} from '@/lib/schemas/domain';
import { DEFAULT_LINE_ITEMS } from '@/lib/budget/businessLogic';
import { revalidatePath } from 'next/cache';

export async function createBudget(formData: FormData) {
  const supabase = await createClient();

  const raw = {
    name: formData.get('name') as string,
    type: formData.get('type') as string,
    period_label: formData.get('period_label') as string,
  };

  const parsed = createBudgetInputSchema.parse(raw);

  const { data: budget, error } = await supabase
    .from(TABLES.BUDGETS)
    .insert({ name: parsed.name, type: parsed.type, period_label: parsed.period_label })
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Create default line items
  const defaults = DEFAULT_LINE_ITEMS[parsed.type] || [];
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
  if (liError) throw new Error(liError.message);

  // Create default tax entry
  const { error: taxError } = await supabase
    .from(TABLES.TAX_ENTRIES)
    .insert({ budget_id: budget.id, label: 'Income Tax Expense', amount: 0 });
  if (taxError) throw new Error(taxError.message);

  revalidatePath('/budgets');
  return { id: budget.id };
}

export async function updateLineItem(formData: FormData) {
  const supabase = await createClient();

  const raw = {
    id: formData.get('id') as string,
    name: formData.get('name') as string | undefined,
    budget_amount: formData.get('budget_amount') as string | undefined,
    actual_amount: formData.get('actual_amount') as string | undefined,
  };

  const updateData: Record<string, unknown> = {};
  if (raw.name) updateData.name = raw.name;
  if (raw.budget_amount !== undefined) updateData.budget_amount = Number(raw.budget_amount);
  if (raw.actual_amount !== undefined) updateData.actual_amount = Number(raw.actual_amount);

  updateLineItemInputSchema.parse({ id: raw.id, ...updateData });

  const { error } = await supabase.from(TABLES.LINE_ITEMS).update(updateData).eq('id', raw.id);
  if (error) throw new Error(error.message);

  revalidatePath('/budgets');
}

export async function addLineItem(formData: FormData) {
  const supabase = await createClient();

  const raw = {
    budget_id: formData.get('budget_id') as string,
    section: formData.get('section') as string,
    name: formData.get('name') as string,
    display_order: Number(formData.get('display_order') ?? 0),
  };

  createLineItemInputSchema.parse(raw);

  const { error } = await supabase.from(TABLES.LINE_ITEMS).insert({
    budget_id: raw.budget_id,
    section: raw.section,
    name: raw.name,
    display_order: raw.display_order,
    budget_amount: 0,
    actual_amount: 0,
    is_subtract: false,
  });
  if (error) throw new Error(error.message);

  revalidatePath('/budgets');
}

export async function removeLineItem(formData: FormData) {
  const supabase = await createClient();

  const id = formData.get('id') as string;
  const budget_id = formData.get('budget_id') as string;

  const { error } = await supabase.from(TABLES.LINE_ITEMS).delete().eq('id', id);
  if (error) throw new Error(error.message);

  revalidatePath(`/budgets/${budget_id}/edit`);
}

export async function updateTaxEntry(formData: FormData) {
  const supabase = await createClient();

  const raw = {
    id: formData.get('id') as string,
    label: formData.get('label') as string | undefined,
    amount: formData.get('amount') as string | undefined,
  };

  const updateData: Record<string, unknown> = {};
  if (raw.label) updateData.label = raw.label;
  if (raw.amount !== undefined) updateData.amount = Number(raw.amount);

  updateTaxEntryInputSchema.parse({ id: raw.id, ...updateData });

  const { error } = await supabase.from(TABLES.TAX_ENTRIES).update(updateData).eq('id', raw.id);
  if (error) throw new Error(error.message);

  revalidatePath('/budgets');
}

export async function deleteBudget(formData: FormData) {
  const supabase = await createClient();

  const id = formData.get('id') as string;

  const { error } = await supabase.from(TABLES.BUDGETS).delete().eq('id', id);
  if (error) throw new Error(error.message);

  revalidatePath('/budgets');
}