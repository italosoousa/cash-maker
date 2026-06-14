import { CurrencyDisplay } from '@/components/shared/currency-display'
import { formatDate } from '@/lib/utils'
import type { TopExpense } from '@/types'

interface TopExpensesListProps {
  expenses: TopExpense[]
}

export function TopExpensesList({ expenses }: TopExpensesListProps) {
  if (expenses.length === 0) {
    return (
      <div className="glass-card p-6 text-center">
        <p className="text-sm text-[var(--gray-500)]">Nenhuma despesa no período selecionado.</p>
      </div>
    )
  }

  return (
    <div className="glass-card p-4 flex flex-col gap-1">
      <h3 className="text-sm font-semibold text-[var(--gray-900)] mb-2 px-2">Maiores despesas</h3>
      {expenses.map(exp => (
        <div key={exp.id} className="flex items-center justify-between gap-3 px-2 py-2 rounded-xl hover:bg-[rgba(200,200,224,0.10)]">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ background: `${exp.categoryColor}22` }}
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: exp.categoryColor }} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--gray-900)] truncate">{exp.description}</p>
              <p className="text-xs text-[var(--gray-500)]">{exp.categoryName} · {formatDate(exp.date)}</p>
            </div>
          </div>
          <CurrencyDisplay value={exp.amount} type="expense" size="sm" className="shrink-0" />
        </div>
      ))}
    </div>
  )
}
