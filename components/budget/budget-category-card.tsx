import * as LucideIcons from 'lucide-react'
import { Pencil } from 'lucide-react'
import { CurrencyDisplay } from '@/components/shared/currency-display'
import { BudgetProgressBar } from '@/components/budget/budget-progress-bar'
import type { BudgetOverviewItem } from '@/types'

function getLucideIcon(name: string): React.ElementType {
  const pascal = name.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('')
  return (LucideIcons as unknown as Record<string, React.ElementType>)[pascal] ?? LucideIcons.Tag
}

interface BudgetCategoryCardProps {
  item: BudgetOverviewItem
  onEdit: (item: BudgetOverviewItem) => void
}

export function BudgetCategoryCard({ item, onEdit }: BudgetCategoryCardProps) {
  const Icon = getLucideIcon(item.categoryIcon)
  const isExceeded = item.status === 'exceeded'

  return (
    <div className="glass-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: `${item.categoryColor}22` }}
          >
            <Icon size={16} style={{ color: item.categoryColor }} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--gray-900)] truncate">{item.categoryName}</p>
            <p className="text-[11px] text-[var(--gray-500)]">{item.percentage}% utilizado</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onEdit(item)}
          aria-label="Editar orçamento"
          className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--gray-500)] hover:bg-[rgba(82,183,136,0.12)] hover:text-[var(--status-income)] transition-colors"
        >
          <Pencil size={15} />
        </button>
      </div>

      <BudgetProgressBar percentage={item.percentage} />

      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] text-[var(--gray-500)] mb-0.5">Gasto / Limite</p>
          <div className="flex items-baseline gap-1.5">
            <CurrencyDisplay value={item.spent} type="expense" size="sm" />
            <span className="text-xs text-[var(--gray-400)]">/</span>
            <CurrencyDisplay value={item.amount} type="neutral" size="sm" />
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-[var(--gray-500)] mb-0.5">{isExceeded ? 'Excedido em' : 'Restante'}</p>
          <CurrencyDisplay value={Math.abs(item.remaining)} type={isExceeded ? 'expense' : 'income'} size="sm" />
        </div>
      </div>
    </div>
  )
}
