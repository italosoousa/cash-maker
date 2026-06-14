'use client'

import { Pencil, Trash2, RotateCcw, ArrowLeftRight } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import { formatDate } from '@/lib/utils'
import type { TransactionData } from '@/types'

function getLucideIcon(name: string): React.ElementType {
  const pascal = name.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('')
  return (LucideIcons as unknown as Record<string, React.ElementType>)[pascal] ?? LucideIcons.Tag
}

function formatAmount(amount: number, type: 'INCOME' | 'EXPENSE' | 'TRANSFER') {
  const fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const sign = type === 'INCOME' ? '+ ' : type === 'EXPENSE' ? '- ' : ''
  return sign + 'R$ ' + fmt.format(amount)
}

interface TransactionRowProps {
  transaction: TransactionData
  viewAccountId?: string
  onEdit:   () => void
  onDelete: () => void
}

export function TransactionRow({ transaction, viewAccountId, onEdit, onDelete }: TransactionRowProps) {
  const { type, amount, description, date, category, deletedAt, account, toAccount, toAccountId } = transaction
  const isDeleted  = !!deletedAt
  const isTransfer = type === 'TRANSFER'
  const isIncome   = type === 'INCOME'
  const isInverted = isTransfer && !!viewAccountId && toAccountId === viewAccountId
  const Icon       = isTransfer ? ArrowLeftRight : category ? getLucideIcon(category.icon) : LucideIcons.Tag

  const transferLabel = isInverted
    ? `${toAccount?.name ?? '?'} ← ${account?.name ?? '?'}`
    : `Transferência: ${account?.name ?? '?'} → ${toAccount?.name ?? '?'}`

  return (
    <div className={`flex items-center gap-3 py-3 px-4 rounded-xl group transition-all
      ${isDeleted ? 'opacity-45' : 'hover:bg-[var(--gray-100)]'}`}>

      {/* Ícone da categoria / transferência */}
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={isTransfer
          ? { background: 'rgba(123,159,199,0.13)', border: '1.5px solid var(--status-info)' }
          : category
            ? { background: category.color + '22', border: `1.5px solid ${category.color}` }
            : { background: 'var(--gray-100)', border: '1.5px solid var(--gray-300)' }
        }
      >
        <Icon size={16} style={{ color: isTransfer ? 'var(--status-info)' : category?.color ?? 'var(--gray-500)' }} />
      </div>

      {/* Descrição + categoria/conta + data */}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${isDeleted ? 'line-through text-[var(--gray-500)]' : 'text-[var(--gray-900)]'}`}>
          {isTransfer ? transferLabel : description}
        </p>
        <p className="text-xs text-[var(--gray-500)] mt-0.5 truncate">
          {isTransfer ? `${description} · ` : `${category?.name} · `}{formatDate(date)}
        </p>
      </div>

      {/* Badges */}
      <div className="flex items-center gap-2 shrink-0">
        {isDeleted && (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-50 text-[var(--status-expense)]">
            Excluída
          </span>
        )}

        {/* Valor */}
        <span className={`font-[var(--font-mono)] font-bold text-sm tabular-nums
          ${isTransfer ? 'text-[var(--status-info)]' : isIncome ? 'text-[var(--status-income)]' : 'text-[var(--status-expense)]'}`}>
          {formatAmount(Number(amount), type)}
        </span>

        {/* Ações — sempre visíveis no mobile, hover no desktop */}
        {!isDeleted && (
          <div className="flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity ml-1">
            <button
              onClick={onEdit}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--gray-500)] hover:bg-[var(--gray-100)] hover:text-[var(--gray-900)] transition-colors"
              title="Editar"
            >
              <Pencil size={13} />
            </button>
            <button
              onClick={onDelete}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--gray-500)] hover:bg-red-50 hover:text-[var(--status-expense)] transition-colors"
              title="Excluir"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}

        {isDeleted && (
          <span title="Excluída (soft delete)"><RotateCcw size={13} className="text-[var(--gray-500)] ml-1" /></span>
        )}
      </div>
    </div>
  )
}
