export const TABLES = {
  BUDGETS: 'app_e248e50a51ed_budgets',
  LINE_ITEMS: 'app_e248e50a51ed_line_items',
  TAX_ENTRIES: 'app_e248e50a51ed_tax_entries',
} as const;

export type TableName = (typeof TABLES)[keyof typeof TABLES];