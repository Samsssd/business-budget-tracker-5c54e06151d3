'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PlusCircle, FileText, Trash2, Edit3, Calendar, Briefcase } from 'lucide-react';
import { useAppStore } from '@/lib/stores/useAppStore';
import { FeedbackState } from '@/components/FeedbackState';
import { CreateBudgetDialog, DeleteBudgetDialog } from '@/components/WorkflowDialogs';

export default function BudgetsPage() {
  const { budgets, budgetsLoading, budgetsError, fetchBudgets, deleteBudget } = useAppStore();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (budgetsLoading === 'idle') {
      fetchBudgets();
    }
  }, [budgetsLoading, fetchBudgets]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Budget Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Manage and track all budgets across your organization.
          </p>
        </div>
        <button
          onClick={() => setShowCreateDialog(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" />
          New Budget
        </button>
      </div>

      <FeedbackState
        state={budgetsLoading === 'loading' ? 'loading' : budgetsLoading === 'error' ? 'error' : budgets.length === 0 ? 'empty' : 'success'}
        errorMessage={budgetsError?.message || 'Failed to load budgets'}
        loadingMessage="Loading budgets..."
        emptyTitle="No budgets yet"
        emptyDescription="Create your first budget to start tracking income and expenses."
        emptyAction={{ label: 'Create Budget', onClick: () => setShowCreateDialog(true) }}
        onRetry={fetchBudgets}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {budgets.map((budget) => (
            <div
              key={budget.id}
              className="group relative rounded-lg border border-zinc-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-zinc-900">{budget.name}</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3 w-3" />
                      {budget.type === 'services' ? 'Services' : 'Goods'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {budget.period_label}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-zinc-400">
                    Updated {new Date(budget.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-zinc-100 pt-3">
                <Link
                  href={`/budgets/${budget.id}/edit`}
                  className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200"
                >
                  <Edit3 className="h-3 w-3" />
                  Edit
                </Link>
                <Link
                  href={`/budgets/${budget.id}/summary`}
                  className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200"
                >
                  <FileText className="h-3 w-3" />
                  Summary
                </Link>
                <button
                  onClick={() => setDeleteTarget({ id: budget.id, name: budget.name })}
                  className="ml-auto inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </FeedbackState>

      {showCreateDialog && (
        <CreateBudgetDialog open={showCreateDialog} onClose={() => setShowCreateDialog(false)} />
      )}

      {deleteTarget && (
        <DeleteBudgetDialog
          open={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          budgetName={deleteTarget.name}
          budgetId={deleteTarget.id}
        />
      )}
    </div>
  );
}