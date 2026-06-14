'use client'

import { Pencil, Trash2 } from 'lucide-react'
import { AccountIcon, ACCOUNT_TYPE_LABELS } from '@/components/accounts/account-icon'
import { CurrencyDisplay } from '@/components/shared/currency-display'
import type { AccountData } from '@/types'

interface AccountCardProps {
  account: AccountData
  onClick: (account: AccountData) => void
  onEdit: (account: AccountData) => void
  onDelete: (account: AccountData) => void
}

export function AccountCard({ account, onClick, onEdit, onDelete }: AccountCardProps) {
  const color = account.color ?? '#52B788'
  const balanceType = account.balance < 0 ? 'expense' : 'income'

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(account)}
      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && onClick(account)}
      className="glass-card p-4 space-y-3 cursor-pointer hover:shadow-[0_16px_40px_rgba(45,106,79,0.14)] transition-shadow"
      style={{ '--acc-color': color, '--acc-bg': `${color}22` } as React.CSSProperties}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[var(--acc-bg)]">
            <AccountIcon type={account.type} size={16} className="text-[var(--acc-color)]" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--gray-900)] truncate">{account.name}</p>
            <p className="text-[11px] text-[var(--gray-500)]">{ACCOUNT_TYPE_LABELS[account.type]}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onEdit(account) }}
            aria-label="Editar conta"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--gray-500)] hover:bg-[rgba(82,183,136,0.12)] hover:text-[var(--status-income)] transition-colors"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onDelete(account) }}
            aria-label="Excluir conta"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--gray-500)] hover:bg-[rgba(224,122,95,0.12)] hover:text-[var(--status-expense)] transition-colors"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div>
        <p className="text-[11px] text-[var(--gray-500)] mb-0.5">Saldo</p>
        <CurrencyDisplay value={account.balance} type={balanceType} size="lg" showSign />
      </div>

      {account.type === 'CREDIT_CARD' && account.creditLimit != null && (
        <div className="pt-2 border-t border-[rgba(200,200,224,0.35)]">
          <p className="text-[11px] text-[var(--gray-500)] mb-0.5">Limite disponível</p>
          <CurrencyDisplay value={account.availableLimit ?? 0} type="neutral" size="sm" />
        </div>
      )}

      {!account.isActive && (
        <p className="text-[11px] font-semibold text-[var(--gray-400)] uppercase tracking-wider">Desativada</p>
      )}
    </div>
  )
}
