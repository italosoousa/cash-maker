import * as LucideIcons from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CurrencyDisplay } from '@/components/shared/currency-display'
import type { CategorySummary } from '@/types'

function getLucideIcon(name: string): React.ElementType {
  const pascal = name.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('')
  return (LucideIcons as unknown as Record<string, React.ElementType>)[pascal] ?? LucideIcons.Tag
}

interface CategoryBreakdownTableProps {
  categories: CategorySummary[]
}

export function CategoryBreakdownTable({ categories }: CategoryBreakdownTableProps) {
  if (categories.length === 0) {
    return (
      <div className="glass-card p-6 text-center">
        <p className="text-sm text-[var(--gray-500)]">Nenhuma despesa no período selecionado.</p>
      </div>
    )
  }

  return (
    <div className="glass-card p-4">
      <h3 className="text-sm font-semibold text-[var(--gray-900)] mb-3 px-2">Gastos por categoria</h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Categoria</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">%</TableHead>
            <TableHead className="text-right">Transações</TableHead>
            <TableHead className="text-right">Ticket médio</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.map(cat => {
            const Icon = getLucideIcon(cat.icon)
            return (
              <TableRow key={cat.categoryId}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ background: `${cat.color}22` }}>
                      <Icon size={14} style={{ color: cat.color }} />
                    </span>
                    <span className="text-sm text-[var(--gray-900)] font-medium">{cat.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <CurrencyDisplay value={cat.total} type="expense" size="sm" />
                </TableCell>
                <TableCell className="text-right text-sm text-[var(--gray-500)]">{cat.percentage}%</TableCell>
                <TableCell className="text-right text-sm text-[var(--gray-500)]">{cat.transactionCount}</TableCell>
                <TableCell className="text-right">
                  <CurrencyDisplay value={cat.averageTicket} type="neutral" size="sm" />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
