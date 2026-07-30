CREATE TABLE IF NOT EXISTS app_e248e50a51ed_budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('services', 'goods')),
  period_label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE app_e248e50a51ed_budgets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS app_e248e50a51ed_budgets_select ON app_e248e50a51ed_budgets;
CREATE POLICY app_e248e50a51ed_budgets_select ON app_e248e50a51ed_budgets
  FOR SELECT USING (true);

DROP POLICY IF EXISTS app_e248e50a51ed_budgets_insert ON app_e248e50a51ed_budgets;
CREATE POLICY app_e248e50a51ed_budgets_insert ON app_e248e50a51ed_budgets
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS app_e248e50a51ed_budgets_update ON app_e248e50a51ed_budgets;
CREATE POLICY app_e248e50a51ed_budgets_update ON app_e248e50a51ed_budgets
  FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS app_e248e50a51ed_budgets_delete ON app_e248e50a51ed_budgets;
CREATE POLICY app_e248e50a51ed_budgets_delete ON app_e248e50a51ed_budgets
  FOR DELETE USING (true);

CREATE TABLE IF NOT EXISTS app_e248e50a51ed_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id UUID NOT NULL REFERENCES app_e248e50a51ed_budgets(id) ON DELETE CASCADE,
  section TEXT NOT NULL CHECK (section IN ('operating_income', 'non_operating_income', 'cogs', 'operating_expenses', 'non_recurring_expenses')),
  name TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  budget_amount NUMERIC NOT NULL DEFAULT 0,
  actual_amount NUMERIC NOT NULL DEFAULT 0,
  is_subtract BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE app_e248e50a51ed_line_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS app_e248e50a51ed_line_items_select ON app_e248e50a51ed_line_items;
CREATE POLICY app_e248e50a51ed_line_items_select ON app_e248e50a51ed_line_items
  FOR SELECT USING (true);

DROP POLICY IF EXISTS app_e248e50a51ed_line_items_insert ON app_e248e50a51ed_line_items;
CREATE POLICY app_e248e50a51ed_line_items_insert ON app_e248e50a51ed_line_items
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS app_e248e50a51ed_line_items_update ON app_e248e50a51ed_line_items;
CREATE POLICY app_e248e50a51ed_line_items_update ON app_e248e50a51ed_line_items
  FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS app_e248e50a51ed_line_items_delete ON app_e248e50a51ed_line_items;
CREATE POLICY app_e248e50a51ed_line_items_delete ON app_e248e50a51ed_line_items
  FOR DELETE USING (true);

CREATE TABLE IF NOT EXISTS app_e248e50a51ed_tax_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id UUID NOT NULL REFERENCES app_e248e50a51ed_budgets(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE app_e248e50a51ed_tax_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS app_e248e50a51ed_tax_entries_select ON app_e248e50a51ed_tax_entries;
CREATE POLICY app_e248e50a51ed_tax_entries_select ON app_e248e50a51ed_tax_entries
  FOR SELECT USING (true);

DROP POLICY IF EXISTS app_e248e50a51ed_tax_entries_insert ON app_e248e50a51ed_tax_entries;
CREATE POLICY app_e248e50a51ed_tax_entries_insert ON app_e248e50a51ed_tax_entries
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS app_e248e50a51ed_tax_entries_update ON app_e248e50a51ed_tax_entries;
CREATE POLICY app_e248e50a51ed_tax_entries_update ON app_e248e50a51ed_tax_entries
  FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS app_e248e50a51ed_tax_entries_delete ON app_e248e50a51ed_tax_entries;
CREATE POLICY app_e248e50a51ed_tax_entries_delete ON app_e248e50a51ed_tax_entries
  FOR DELETE USING (true);

CREATE INDEX IF NOT EXISTS idx_line_items_budget_id ON app_e248e50a51ed_line_items(budget_id);
CREATE INDEX IF NOT EXISTS idx_line_items_section ON app_e248e50a51ed_line_items(budget_id, section, display_order);
CREATE INDEX IF NOT EXISTS idx_tax_entries_budget_id ON app_e248e50a51ed_tax_entries(budget_id);