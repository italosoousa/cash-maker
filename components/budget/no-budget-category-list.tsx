import * as LucideIcons from 'lucide-react'
import { Plus } from 'lucide-react'
import { CurrencyDisplay } from '@/components/shared/currency-display'
import type { NoBudgetCategoryItem } from '@/types'

function getLucideIcon(name: string): React.ElementType {
  const pascal = name.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('')
  return (LucideIcons as unknown as Record<string, React.ElementType>)[pascal] ?? LucideIcons.Tag
}

interface NoBudgetCategoryListProps {
  items: NoBudgetCategoryItem[]
  onDefine: (item: NoBudgetCategoryItem) => void
}

export function NoBudgetCategoryList({ items, onDefine }: NoBudgetCategoryListProps) {
  if (items.length === 0) return null

  return (
    <div className="glass-card p-4">
      <h3 className="text-sm font-semibold text-[var(--gray-900)] mb-3 px-1">Sem orçamento definido</h3>
      <div className="space-y-1">
        {items.map(item => {
          const Icon = getLucideIcon(item.categoryIcon)
          return (
            <div key={item.categoryId} className="flex items-center justify-between gap-2 py-2 px-1 rounded-xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: `${item.categoryColor}22` }}
                >
                  <Icon size={14} style={{ color: item.categoryColor }} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--gray-900)] truncate">{item.categoryName}</p>
                  <CurrencyDisplay value={item.spent} type="expense" size="sm" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDefine(item)}
                className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--status-income)] bg-[rgba(82,183,136,0.12)] hover:bg-[rgba(82,183,136,0.20)] transition-colors"
              >
                <Plus size={13} />
                Definir orçamento
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
