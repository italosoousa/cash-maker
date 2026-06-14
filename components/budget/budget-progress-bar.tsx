import { cn } from '@/lib/utils'

interface BudgetProgressBarProps {
  percentage: number
  className?: string
}

export function BudgetProgressBar({ percentage, className }: BudgetProgressBarProps) {
  const colorClass =
    percentage >= 100 ? 'bg-[var(--status-expense)]' :
    percentage >= 80  ? 'bg-[var(--status-warn)]' :
    'bg-[var(--status-income)]'

  return (
    <div className={cn('w-full h-2 rounded-full bg-[rgba(200,200,224,0.25)] overflow-hidden', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-700', colorClass)}
        style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
      />
    </div>
  )
}
