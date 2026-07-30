export type BudgetType = 'services' | 'goods';

export type LineItemSection =
  | 'operating_income'
  | 'non_operating_income'
  | 'cogs'
  | 'operating_expenses'
  | 'non_recurring_expenses';

export interface Budget {
  id: string;
  name: string;
  type: BudgetType;
  period_label: string;
  created_at: string;
  updated_at: string;
}

export interface LineItem {
  id: string;
  budget_id: string;
  section: LineItemSection;
  name: string;
  display_order: number;
  budget_amount: number;
  actual_amount: number;
  is_subtract: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaxEntry {
  id: string;
  budget_id: string;
  label: string;
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface BudgetWithDetails extends Budget {
  line_items: LineItem[];
  tax_entries: TaxEntry[];
}

export interface SectionTotals {
  operating_income: { budget: number; actual: number };
  non_operating_income: { budget: number; actual: number };
  cogs: { budget: number; actual: number };
  operating_expenses: { budget: number; actual: number };
  non_recurring_expenses: { budget: number; actual: number };
}

export interface ComputedTotals {
  total_income: { budget: number; actual: number };
  gross_profit: { budget: number; actual: number } | null;
  total_expenses: { budget: number; actual: number };
  net_income_before_taxes: { budget: number; actual: number };
  income_tax_expense: { budget: number; actual: number };
  net_income: { budget: number; actual: number };
}

export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface StoreError {
  message: string;
  code?: string;
}