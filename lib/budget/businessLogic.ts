import type { LineItem, LineItemSection, SectionTotals, ComputedTotals, TaxEntry } from '@/lib/types/domain';

export function computeSectionTotals(items: LineItem[]): SectionTotals {
  const sections: LineItemSection[] = ['operating_income', 'non_operating_income', 'cogs', 'operating_expenses', 'non_recurring_expenses'];
  const result: Record<LineItemSection, { budget: number; actual: number }> = {
    operating_income: { budget: 0, actual: 0 },
    non_operating_income: { budget: 0, actual: 0 },
    cogs: { budget: 0, actual: 0 },
    operating_expenses: { budget: 0, actual: 0 },
    non_recurring_expenses: { budget: 0, actual: 0 },
  };

  for (const section of sections) {
    const sectionItems = items.filter((i) => i.section === section);
    let budget = 0;
    let actual = 0;

    for (const item of sectionItems) {
      if (item.is_subtract) {
        budget -= item.budget_amount;
        actual -= item.actual_amount;
      } else {
        budget += item.budget_amount;
        actual += item.actual_amount;
      }
    }

    result[section] = { budget, actual };
  }

  return result;
}

export function computeTotals(
  totals: SectionTotals,
  budgetType: 'services' | 'goods',
  taxEntries: TaxEntry[],
): ComputedTotals {
  const incomeTaxBudget = taxEntries.reduce((s, t) => s + t.amount, 0);
  const incomeTaxActual = 0; // Tax entries are manual input with only amount; we treat amount as budget for comparison

  if (budgetType === 'goods') {
    const grossProfitBudget = totals.cogs.budget !== 0
      ? (totals.operating_income.budget - totals.cogs.budget)
      : totals.operating_income.budget;
    const grossProfitActual = totals.cogs.actual !== 0
      ? (totals.operating_income.actual - totals.cogs.actual)
      : totals.operating_income.actual;

    const totalIncomeBudget = grossProfitBudget + totals.non_operating_income.budget;
    const totalIncomeActual = grossProfitActual + totals.non_operating_income.actual;

    const totalExpensesBudget = totals.operating_expenses.budget + totals.non_recurring_expenses.budget;
    const totalExpensesActual = totals.operating_expenses.actual + totals.non_recurring_expenses.actual;

    const nibtBudget = totalIncomeBudget - totalExpensesBudget;
    const nibtActual = totalIncomeActual - totalExpensesActual;

    const netIncomeBudget = nibtBudget - incomeTaxBudget;
    const netIncomeActual = nibtActual - incomeTaxActual;

    return {
      total_income: { budget: totalIncomeBudget, actual: totalIncomeActual },
      gross_profit: { budget: grossProfitBudget, actual: grossProfitActual },
      total_expenses: { budget: totalExpensesBudget, actual: totalExpensesActual },
      net_income_before_taxes: { budget: nibtBudget, actual: nibtActual },
      income_tax_expense: { budget: incomeTaxBudget, actual: incomeTaxActual },
      net_income: { budget: netIncomeBudget, actual: netIncomeActual },
    };
  }

  // Services model
  const totalIncomeBudget = totals.operating_income.budget + totals.non_operating_income.budget;
  const totalIncomeActual = totals.operating_income.actual + totals.non_operating_income.actual;

  const totalExpensesBudget = totals.operating_expenses.budget + totals.non_recurring_expenses.budget;
  const totalExpensesActual = totals.operating_expenses.actual + totals.non_recurring_expenses.actual;

  const nibtBudget = totalIncomeBudget - totalExpensesBudget;
  const nibtActual = totalIncomeActual - totalExpensesActual;

  const netIncomeBudget = nibtBudget - incomeTaxBudget;
  const netIncomeActual = nibtActual - incomeTaxActual;

  return {
    total_income: { budget: totalIncomeBudget, actual: totalIncomeActual },
    gross_profit: null,
    total_expenses: { budget: totalExpensesBudget, actual: totalExpensesActual },
    net_income_before_taxes: { budget: nibtBudget, actual: nibtActual },
    income_tax_expense: { budget: incomeTaxBudget, actual: incomeTaxActual },
    net_income: { budget: netIncomeBudget, actual: netIncomeActual },
  };
}

export function difference(budget: number, actual: number): number {
  return actual - budget;
}

export const DEFAULT_LINE_ITEMS: Record<string, Array<{ section: LineItemSection; name: string; display_order: number; is_subtract: boolean }>> = {
  services: [
    { section: 'operating_income', name: 'Category 1', display_order: 0, is_subtract: false },
    { section: 'operating_income', name: 'Category 2', display_order: 1, is_subtract: false },
    { section: 'operating_income', name: 'Category 3', display_order: 2, is_subtract: false },
    { section: 'operating_income', name: 'Category 4', display_order: 3, is_subtract: false },
    { section: 'operating_income', name: 'Other Income', display_order: 4, is_subtract: false },
    { section: 'non_operating_income', name: 'Interest Income', display_order: 0, is_subtract: false },
    { section: 'non_operating_income', name: 'Rental Income', display_order: 1, is_subtract: false },
    { section: 'non_operating_income', name: 'Gifts/Donations', display_order: 2, is_subtract: false },
    { section: 'non_operating_income', name: 'Other Non-Operating', display_order: 3, is_subtract: false },
    { section: 'operating_expenses', name: 'Accounting & Legal', display_order: 0, is_subtract: false },
    { section: 'operating_expenses', name: 'Advertising & Marketing', display_order: 1, is_subtract: false },
    { section: 'operating_expenses', name: 'Bank Charges', display_order: 2, is_subtract: false },
    { section: 'operating_expenses', name: 'Computer & IT', display_order: 3, is_subtract: false },
    { section: 'operating_expenses', name: 'Continuing Education', display_order: 4, is_subtract: false },
    { section: 'operating_expenses', name: 'Dues & Subscriptions', display_order: 5, is_subtract: false },
    { section: 'operating_expenses', name: 'Employee Benefits', display_order: 6, is_subtract: false },
    { section: 'operating_expenses', name: 'Equipment Rental', display_order: 7, is_subtract: false },
    { section: 'operating_expenses', name: 'Insurance', display_order: 8, is_subtract: false },
    { section: 'operating_expenses', name: 'Licenses & Permits', display_order: 9, is_subtract: false },
    { section: 'operating_expenses', name: 'Office Supplies', display_order: 10, is_subtract: false },
    { section: 'operating_expenses', name: 'Payroll', display_order: 11, is_subtract: false },
    { section: 'operating_expenses', name: 'Payroll Taxes', display_order: 12, is_subtract: false },
    { section: 'operating_expenses', name: 'Postage & Delivery', display_order: 13, is_subtract: false },
    { section: 'operating_expenses', name: 'Professional Fees', display_order: 14, is_subtract: false },
    { section: 'operating_expenses', name: 'Rent', display_order: 15, is_subtract: false },
    { section: 'operating_expenses', name: 'Telephone & Internet', display_order: 16, is_subtract: false },
    { section: 'operating_expenses', name: 'Travel', display_order: 17, is_subtract: false },
    { section: 'operating_expenses', name: 'Utilities', display_order: 18, is_subtract: false },
    { section: 'operating_expenses', name: 'Other Expenses', display_order: 19, is_subtract: false },
    { section: 'non_recurring_expenses', name: 'Furniture, Equip, Software', display_order: 0, is_subtract: false },
    { section: 'non_recurring_expenses', name: 'Gifts Given', display_order: 1, is_subtract: false },
    { section: 'non_recurring_expenses', name: 'Other Non-Recurring', display_order: 2, is_subtract: false },
  ],
  goods: [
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
    { section: 'operating_expenses', name: 'Accounting & Legal', display_order: 0, is_subtract: false },
    { section: 'operating_expenses', name: 'Advertising & Marketing', display_order: 1, is_subtract: false },
    { section: 'operating_expenses', name: 'Bank Charges', display_order: 2, is_subtract: false },
    { section: 'operating_expenses', name: 'Computer & IT', display_order: 3, is_subtract: false },
    { section: 'operating_expenses', name: 'Continuing Education', display_order: 4, is_subtract: false },
    { section: 'operating_expenses', name: 'Dues & Subscriptions', display_order: 5, is_subtract: false },
    { section: 'operating_expenses', name: 'Employee Benefits', display_order: 6, is_subtract: false },
    { section: 'operating_expenses', name: 'Equipment Rental', display_order: 7, is_subtract: false },
    { section: 'operating_expenses', name: 'Insurance', display_order: 8, is_subtract: false },
    { section: 'operating_expenses', name: 'Licenses & Permits', display_order: 9, is_subtract: false },
    { section: 'operating_expenses', name: 'Office Supplies', display_order: 10, is_subtract: false },
    { section: 'operating_expenses', name: 'Payroll', display_order: 11, is_subtract: false },
    { section: 'operating_expenses', name: 'Payroll Taxes', display_order: 12, is_subtract: false },
    { section: 'operating_expenses', name: 'Postage & Delivery', display_order: 13, is_subtract: false },
    { section: 'operating_expenses', name: 'Professional Fees', display_order: 14, is_subtract: false },
    { section: 'operating_expenses', name: 'Rent', display_order: 15, is_subtract: false },
    { section: 'operating_expenses', name: 'Telephone & Internet', display_order: 16, is_subtract: false },
    { section: 'operating_expenses', name: 'Travel', display_order: 17, is_subtract: false },
    { section: 'operating_expenses', name: 'Utilities', display_order: 18, is_subtract: false },
    { section: 'operating_expenses', name: 'Other Expenses', display_order: 19, is_subtract: false },
    { section: 'non_recurring_expenses', name: 'Furniture, Equip, Software', display_order: 0, is_subtract: false },
    { section: 'non_recurring_expenses', name: 'Gifts Given', display_order: 1, is_subtract: false },
    { section: 'non_recurring_expenses', name: 'Other Non-Recurring', display_order: 2, is_subtract: false },
  ],
};