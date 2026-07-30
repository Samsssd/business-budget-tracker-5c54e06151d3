import { z } from 'zod/v4';

const budgetTypeSchema = z.enum(['services', 'goods']);

const lineItemSectionSchema = z.enum([
  'operating_income',
  'non_operating_income',
  'cogs',
  'operating_expenses',
  'non_recurring_expenses',
]);

export const budgetSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Budget name is required'),
  type: budgetTypeSchema,
  period_label: z.string().min(1, 'Period label is required'),
  created_at: z.string(),
  updated_at: z.string(),
});

export const lineItemSchema = z.object({
  id: z.string().uuid(),
  budget_id: z.string().uuid(),
  section: lineItemSectionSchema,
  name: z.string().min(1, 'Line item name is required'),
  display_order: z.coerce.number().int().min(0),
  budget_amount: z.coerce.number().finite(),
  actual_amount: z.coerce.number().finite(),
  is_subtract: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const taxEntrySchema = z.object({
  id: z.string().uuid(),
  budget_id: z.string().uuid(),
  label: z.string().min(1, 'Tax label is required'),
  amount: z.coerce.number().finite(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const createBudgetInputSchema = z.object({
  name: z.string().min(1, 'Budget name is required'),
  type: budgetTypeSchema,
  period_label: z.string().min(1, 'Period label is required'),
});

export const updateLineItemInputSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).optional(),
  budget_amount: z.coerce.number().finite().optional(),
  actual_amount: z.coerce.number().finite().optional(),
  display_order: z.coerce.number().int().min(0).optional(),
  is_subtract: z.boolean().optional(),
});

export const createLineItemInputSchema = z.object({
  budget_id: z.string().uuid(),
  section: lineItemSectionSchema,
  name: z.string().min(1, 'Line item name is required'),
  display_order: z.coerce.number().int().min(0).default(0),
  budget_amount: z.coerce.number().finite().default(0),
  actual_amount: z.coerce.number().finite().default(0),
  is_subtract: z.boolean().default(false),
});

export const updateTaxEntryInputSchema = z.object({
  id: z.string().uuid(),
  label: z.string().min(1).optional(),
  amount: z.coerce.number().finite().optional(),
});

export const createTaxEntryInputSchema = z.object({
  budget_id: z.string().uuid(),
  label: z.string().min(1, 'Tax label is required'),
  amount: z.coerce.number().finite().default(0),
});

export type CreateBudgetInput = z.infer<typeof createBudgetInputSchema>;
export type UpdateLineItemInput = z.infer<typeof updateLineItemInputSchema>;
export type CreateLineItemInput = z.infer<typeof createLineItemInputSchema>;
export type UpdateTaxEntryInput = z.infer<typeof updateTaxEntryInputSchema>;
export type CreateTaxEntryInput = z.infer<typeof createTaxEntryInputSchema>;