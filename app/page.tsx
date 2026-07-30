'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { BarChart3, PlusCircle, TrendingUp, TrendingDown, Wallet, FileText, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/lib/stores/useAppStore';
import { FeedbackState } from '@/components/FeedbackState';

export default function HomePage() {
  const { budgets, budgetsLoading, budgetsError, fetchBudgets } = useAppStore();

  useEffect(() => {
    if (budgetsLoading === 'idle') {
      fetchBudgets();
    }
  }, [budgetsLoading, fetchBudgets]);

  // Compute aggregate summary from the last 3 budgets
  const recentBudgets = budgets.slice(0, 3);
  const totalBudgetAmount = recentBudgets.length;

  return (
    <div className="space-y-8">
      {/* Hero section */}
      <div className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 px-6 py-10 text-white sm:px-10">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Business Budget Tracker
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-blue-100 sm:text-base">
          Suivez votre budget d&apos;entreprise avec des calculs automatiques d&apos;écarts, des rapports clairs et
          deux modèles d&apos;entreprise (Services et Biens).
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/budgets"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-medium text-blue-700 shadow-sm transition-colors hover:bg-blue-50"
          >
            <PlusCircle className="h-4 w-4" />
            Nouveau Budget
          </Link>
          <Link
            href="/budgets"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/20"
          >
            <BarChart3 className="h-4 w-4" />
            Voir les Budgets
          </Link>
        </div>
      </div>

      {/* Summary cards */}
      <FeedbackState
        state={budgetsLoading === 'loading' ? 'loading' : budgetsLoading === 'error' ? 'error' : 'success'}
        errorMessage={budgetsError?.message || 'Failed to load summary'}
        loadingMessage="Loading summary..."
        onRetry={fetchBudgets}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-500">
              <Wallet className="h-4 w-4" />
              Total Budgets
            </div>
            <p className="mt-2 text-2xl font-semibold text-zinc-900">{totalBudgetAmount}</p>
            <p className="mt-1 text-xs text-zinc-400">
              {budgets.filter((b) => b.type === 'services').length} Services &middot;{' '}
              {budgets.filter((b) => b.type === 'goods').length} Goods
            </p>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-500">
              <TrendingUp className="h-4 w-4 text-green-500" />
              Income Tracking
            </div>
            <p className="mt-2 text-sm text-zinc-600">
              Suivi des revenus d&apos;exploitation et non-exploitation avec totaux automatiques.
            </p>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-500">
              <TrendingDown className="h-4 w-4 text-red-500" />
              Expense Analysis
            </div>
            <p className="mt-2 text-sm text-zinc-600">
              Dépenses d&apos;exploitation et non récurrentes avec calcul du résultat net.
            </p>
          </div>
        </div>
      </FeedbackState>

      {/* Quick navigation */}
      <div className="rounded-lg border border-zinc-200 bg-white">
        <div className="border-b border-zinc-100 px-5 py-3">
          <h2 className="text-sm font-semibold text-zinc-700">Navigation Rapide</h2>
        </div>
        <div className="divide-y divide-zinc-100">
          <Link
            href="/budgets"
            className="flex items-center justify-between px-5 py-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-blue-500" />
              <span>Tableau de Bord des Budgets</span>
            </div>
            <ArrowRight className="h-4 w-4 text-zinc-400" />
          </Link>

          {budgets.length > 0 && (
            <Link
              href={`/budgets/${budgets[0].id}/edit`}
              className="flex items-center justify-between px-5 py-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
            >
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-500" />
                <span>Modifier le Dernier Budget</span>
              </div>
              <ArrowRight className="h-4 w-4 text-zinc-400" />
            </Link>
          )}

          {budgets.length > 0 && (
            <Link
              href={`/budgets/${budgets[0].id}/summary`}
              className="flex items-center justify-between px-5 py-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
            >
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-500" />
                <span>Rapport Sommaire du Dernier Budget</span>
              </div>
              <ArrowRight className="h-4 w-4 text-zinc-400" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}