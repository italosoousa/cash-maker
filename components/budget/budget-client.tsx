'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Wallet } from 'lucide-react'
import { PeriodSelector } from '@/components/budget/period-selector'
import { BudgetSummaryCards } from '@/components/budget/budget-summary-cards'
import { BudgetCategoryCard } from '@/components/budget/budget-category-card'
import { NoBudgetCategoryList } from '@/components/budget/no-budget-category-list'
import { BudgetFormSheet, type BudgetFormTarget } from '@/components/budget/budget-form-sheet'
import { ReplicateBudgetButton } from '@/components/budget/replicate-budget-button'
import { currentMonthYearBRT } from '@/lib/utils'
import type { BudgetOverviewResponse, BudgetOverviewItem, NoBudgetCategoryItem } from '@/types'

export function BudgetClient() {
  const initial = currentMonthYearBRT()

  const [month, setMonth] = useState(initial.month)
  const [year, setYear]   = useState(initial.year)

  const [overview, setOverview] = useState<BudgetOverviewResponse | null>(null)
  const [loading, setLoading]   = useState(true)

  const [formOpen, setFormOpen] = useState(false)
  const [formTarget, setFormTarget] = useState<BudgetFormTarget | null>(null)

  const fetchOverview = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/budget?month=${month}&year=${year}`)
      if (!res.ok) throw new Error()
      const json = await res.json()
      setOverview(json.data)
    } catch { /* keep previous data on error */ }
    finally { setLoading(false) }
  }, [month, year])

  useEffect(() => { fetchOverview() }, [fetchOverview])

  function openEdit(item: BudgetOverviewItem) {
    setFormTarget({
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      categoryIcon: item.categoryIcon,
      categoryColor: item.categoryColor,
      budgetId: item.budgetId,
      amount: item.amount,
    })
    setFormOpen(true)
  }

  function openDefine(item: NoBudgetCategoryItem) {
    setFormTarget({
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      categoryIcon: item.categoryIcon,
      categoryColor: item.categoryColor,
    })
    setFormOpen(true)
  }

  function handleFormSuccess() {
    setFormOpen(false)
    fetchOverview()
  }

  const isEmpty = !!overview && overview.budgeted.length === 0 && overview.noBudget.length === 0

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-space-grotesk)] font-bold text-[27px] tracking-[-0.02em] text-[var(--gray-900)] leading-tight">
            Orçamento
          </h1>
          <p className="text-[13px] text-[var(--gray-500)] mt-0.5">Limites de gasto por categoria</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <ReplicateBudgetButton month={month} year={year} onReplicated={fetchOverview} />
          <PeriodSelector month={month} year={year} onChange={(m, y) => { setMonth(m); setYear(y) }} />
        </div>
      </div>

      {loading && !overview ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-[var(--gray-400)]" />
        </div>
      ) : isEmpty ? (
        <div className="glass-card p-10 flex flex-col items-center gap-2 text-center">
          <Wallet size={32} strokeWidth={1.5} className="text-[var(--gray-300)]" />
          <p className="text-sm text-[var(--gray-500)]">Nenhuma categoria com movimentação no período.</p>
        </div>
      ) : overview && (
        <div className="space-y-4">
          <BudgetSummaryCards summary={overview.summary} />

          {overview.budgeted.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {overview.budgeted.map(item => (
                <BudgetCategoryCard key={item.categoryId} item={item} onEdit={openEdit} />
              ))}
            </div>
          )}

          <NoBudgetCategoryList items={overview.noBudget} onDefine={openDefine} />
        </div>
      )}

      <BudgetFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        target={formTarget}
        month={month}
        year={year}
        onSuccess={handleFormSuccess}
      />
    </div>
  )
}
