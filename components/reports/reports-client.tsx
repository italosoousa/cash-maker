'use client'

import { useCallback, useEffect, useState } from 'react'
import { BarChart3, Loader2 } from 'lucide-react'
import { PeriodSelector } from '@/components/reports/period-selector'
import { ComparisonToggle } from '@/components/reports/comparison-toggle'
import { ExportButton } from '@/components/reports/export-button'
import { SummaryCards } from '@/components/reports/summary-cards'
import { CategoryBreakdownTable } from '@/components/reports/category-breakdown-table'
import { TopExpensesList } from '@/components/reports/top-expenses-list'
import { TrendBarChart } from '@/components/reports/trend-bar-chart'
import { BalanceTrendChart } from '@/components/reports/balance-trend-chart'
import { currentMonthYearBRT } from '@/lib/utils'
import type { MonthlyReport, TrendPoint } from '@/types'

export function ReportsClient() {
  const initial = currentMonthYearBRT()

  const [month,   setMonth]   = useState(initial.month)
  const [year,    setYear]    = useState(initial.year)
  const [compare, setCompare] = useState(false)

  const [report,  setReport]  = useState<MonthlyReport | null>(null)
  const [trend,   setTrend]   = useState<TrendPoint[] | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchReport = useCallback(async () => {
    setLoading(true)
    try {
      const [reportRes, trendRes] = await Promise.all([
        fetch(`/api/reports/monthly?month=${month}&year=${year}&compare=${compare}`),
        fetch('/api/reports/trend?months=6'),
      ])
      if (!reportRes.ok || !trendRes.ok) throw new Error()

      const reportJson = await reportRes.json()
      const trendJson  = await trendRes.json()

      setReport(reportJson.data)
      setTrend(trendJson.data)
    } catch { /* keep previous data on error */ }
    finally { setLoading(false) }
  }, [month, year, compare])

  useEffect(() => { fetchReport() }, [fetchReport])

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] font-bold text-[27px] tracking-[-0.02em] text-[var(--gray-900)] leading-tight">
            Relatórios
          </h1>
          <p className="text-[13px] text-[var(--gray-500)] mt-0.5">Visão mensal e exportação de dados</p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <ComparisonToggle checked={compare} onChange={setCompare} />
          <PeriodSelector month={month} year={year} onChange={(m, y) => { setMonth(m); setYear(y) }} />
          <ExportButton month={month} year={year} />
        </div>
      </div>

      {loading && !report ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-[var(--gray-400)]" />
        </div>
      ) : report?.isEmpty ? (
        <div className="glass-card p-10 flex flex-col items-center gap-2 text-center">
          <BarChart3 size={32} strokeWidth={1.5} className="text-[var(--gray-300)]" />
          <p className="text-sm text-[var(--gray-500)]">Nenhuma transação no período selecionado.</p>
        </div>
      ) : report && (
        <div className="space-y-4">
          <SummaryCards
            totalIncome={report.totalIncome}
            totalExpense={report.totalExpense}
            balance={report.balance}
            savingsRate={report.savingsRate}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <CategoryBreakdownTable categories={report.topCategories} />
            <TopExpensesList expenses={report.topExpenses} />
          </div>

          {trend && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <TrendBarChart data={trend} />
              <BalanceTrendChart data={trend} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
