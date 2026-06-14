import { Wallet, TrendingDown } from 'lucide-react'
import { CurrencyDisplay } from '@/components/shared/currency-display'
import type { BudgetSummary } from '@/types'

interface BudgetSummaryCardsProps {
  summary: BudgetSummary
}

export function BudgetSummaryCards({ summary }: BudgetSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="glass-card flex items-center justify-between p-5">
        <div>
          <p className="text-[12px] text-[var(--gray-500)] font-medium mb-1">Total Orçado</p>
          <CurrencyDisplay value={summary.totalBudgeted} type="income" size="lg" />
        </div>
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-[rgba(82,183,136,0.12)] border border-[rgba(82,183,136,0.30)]">
          <Wallet size={20} className="text-[var(--status-income)]" />
        </div>
      </div>

      <div className="glass-card flex items-center justify-between p-5">
        <div>
          <p className="text-[12px] text-[var(--gray-500)] font-medium mb-1">Total Gasto</p>
          <CurrencyDisplay value={summary.totalSpent} type="expense" size="lg" />
        </div>
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-[rgba(224,122,95,0.12)] border border-[rgba(224,122,95,0.30)]">
          <TrendingDown size={20} className="text-[var(--status-expense)]" />
        </div>
      </div>
    </div>
  )
}
