import { Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CurrencyDisplay } from '@/components/shared/currency-display'
import type { NetWorthSummary } from '@/types'

interface NetWorthCardProps {
  netWorth: NetWorthSummary
}

export function NetWorthCard({ netWorth }: NetWorthCardProps) {
  const isNegative = netWorth.netWorth < 0

  return (
    <div
      className={cn(
        'glass-card p-5 space-y-4',
        isNegative && 'border-[var(--status-expense)]',
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-[rgba(82,183,136,0.15)]">
            <Wallet size={18} className="text-[var(--status-income)]" />
          </span>
          <p className="text-sm font-semibold text-[var(--gray-900)]">Patrimônio Líquido</p>
        </div>
        {isNegative && (
          <span className="text-[11px] font-semibold text-[var(--status-expense)] uppercase tracking-wider">
            Passivos &gt; Ativos
          </span>
        )}
      </div>

      <CurrencyDisplay
        value={netWorth.netWorth}
        type={isNegative ? 'expense' : 'income'}
        size="xl"
        showSign
      />

      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[rgba(200,200,224,0.35)]">
        <div>
          <p className="text-[11px] text-[var(--gray-500)] mb-0.5">Ativos</p>
          <CurrencyDisplay value={netWorth.assets} type="income" size="sm" />
        </div>
        <div>
          <p className="text-[11px] text-[var(--gray-500)] mb-0.5">Passivos</p>
          <CurrencyDisplay value={netWorth.liabilities} type="expense" size="sm" />
        </div>
      </div>
    </div>
  )
}
