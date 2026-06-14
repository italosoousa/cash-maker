import { ArrowDownRight, ArrowUpRight, PiggyBank, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { CurrencyDisplay } from '@/components/shared/currency-display'
import { cn } from '@/lib/utils'
import type { MetricWithComparison } from '@/types'

interface SummaryCardsProps {
  totalIncome: MetricWithComparison
  totalExpense: MetricWithComparison
  balance: MetricWithComparison
  savingsRate: MetricWithComparison | null
}

function ComparisonBadge({ metric, goodDirection }: { metric: MetricWithComparison; goodDirection: 'up' | 'down' }) {
  if (metric.previousValue === null) return null

  if (metric.change === null) {
    return (
      <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-[rgba(136,136,170,.14)] text-[var(--gray-500)]">
        Sem comparação
      </span>
    )
  }

  if (metric.change === 0) {
    return (
      <span className="inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-full bg-[rgba(136,136,170,.14)] text-[var(--gray-500)]">
        —
      </span>
    )
  }

  const isUp   = metric.change > 0
  const isGood = goodDirection === 'up' ? isUp : !isUp
  const Icon   = isUp ? ArrowUpRight : ArrowDownRight

  return (
    <span className={cn(
      'inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full',
      isGood
        ? 'bg-[rgba(82,183,136,.14)] text-[var(--status-income)]'
        : 'bg-[rgba(244,230,226,.8)] text-[var(--status-expense)]',
    )}>
      <Icon size={11} />
      {Math.abs(metric.change).toFixed(1)}%
    </span>
  )
}

function MetricCard({ label, icon: Icon, value, type, metric, goodDirection }: {
  label: string
  icon: React.ElementType
  value: number
  type: 'income' | 'expense' | 'neutral'
  metric: MetricWithComparison
  goodDirection: 'up' | 'down'
}) {
  return (
    <div className="glass-card p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--gray-500)] flex items-center gap-1.5">
          <Icon size={14} />
          {label}
        </span>
        <ComparisonBadge metric={metric} goodDirection={goodDirection} />
      </div>
      <CurrencyDisplay value={value} type={type} size="lg" />
    </div>
  )
}

function SavingsRateCard({ savingsRate }: { savingsRate: MetricWithComparison | null }) {
  return (
    <div className="glass-card p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--gray-500)] flex items-center gap-1.5">
          <PiggyBank size={14} />
          Taxa de Economia
        </span>
        {savingsRate && <ComparisonBadge metric={savingsRate} goodDirection="up" />}
      </div>
      {savingsRate === null ? (
        <span className="text-2xl font-[var(--font-mono)] font-bold text-[var(--gray-500)]">—</span>
      ) : (
        <span className="text-2xl font-[var(--font-mono)] font-bold text-[var(--gray-900)]">
          {savingsRate.value.toFixed(1)}%
        </span>
      )}
    </div>
  )
}

export function SummaryCards({ totalIncome, totalExpense, balance, savingsRate }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <MetricCard label="Receitas" icon={TrendingUp} value={totalIncome.value} type="income" metric={totalIncome} goodDirection="up" />
      <MetricCard label="Despesas" icon={TrendingDown} value={totalExpense.value} type="expense" metric={totalExpense} goodDirection="down" />
      <MetricCard label="Saldo" icon={Wallet} value={balance.value} type={balance.value >= 0 ? 'income' : 'expense'} metric={balance} goodDirection="up" />
      <SavingsRateCard savingsRate={savingsRate} />
    </div>
  )
}
