'use client'

import { useState, useEffect } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import * as LucideIcons from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { budgetUpsertSchema } from '@/lib/validations/budget'

function getLucideIcon(name: string): React.ElementType {
  const pascal = name.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('')
  return (LucideIcons as unknown as Record<string, React.ElementType>)[pascal] ?? LucideIcons.Tag
}

export interface BudgetFormTarget {
  categoryId: string
  categoryName: string
  categoryIcon: string
  categoryColor: string
  budgetId?: string
  amount?: number
}

interface BudgetFormSheetProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  target: BudgetFormTarget | null
  month: number
  year: number
  onSuccess: () => void
}

export function BudgetFormSheet({ open, onOpenChange, target, month, year, onSuccess }: BudgetFormSheetProps) {
  const isEdit = !!target?.budgetId
  const [amount, setAmount]   = useState('')
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError]     = useState('')

  useEffect(() => {
    setAmount(target?.amount != null ? String(target.amount) : '')
    setError('')
  }, [target, open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!target) return

    const parsed = budgetUpsertSchema.safeParse({
      categoryId: target.categoryId,
      amount,
      month,
      year,
    })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Valor inválido')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Erro ao salvar orçamento'); return }
      toast.success(isEdit ? 'Orçamento atualizado!' : 'Orçamento definido!')
      onOpenChange(false)
      onSuccess()
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!target?.budgetId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/budget/${target.budgetId}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Erro ao remover orçamento'); return }
      toast.success('Orçamento removido!')
      onOpenChange(false)
      onSuccess()
    } finally {
      setDeleting(false)
    }
  }

  if (!target) return null

  const Icon = getLucideIcon(target.categoryIcon)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="glass-sheet w-full sm:max-w-[420px] p-0 flex flex-col overflow-hidden rounded-l-3xl"
      >
        <div
          className="px-6 pt-6 pb-5 shrink-0"
          style={{
            background: `${target.categoryColor}14`,
            borderBottom: `1px solid ${target.categoryColor}40`,
          }}
        >
          <SheetHeader className="mb-4 text-left">
            <SheetTitle className="text-lg font-bold text-[var(--gray-900)] font-[var(--font-space-grotesk)]">
              {isEdit ? 'Editar orçamento' : 'Definir orçamento'}
            </SheetTitle>
          </SheetHeader>

          <div className="flex items-center gap-3">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `${target.categoryColor}22` }}
            >
              <Icon size={18} style={{ color: target.categoryColor }} />
            </span>
            <p className="font-semibold text-[var(--gray-900)]">{target.categoryName}</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <form id="budget-form" onSubmit={handleSubmit} className="px-6 py-5 space-y-4" noValidate>
            <div
              className="rounded-2xl px-4 py-4"
              style={{
                background: 'rgba(255,255,255,0.60)',
                border: `1px solid ${error ? 'var(--status-expense)' : `${target.categoryColor}40`}`,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)',
              }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: target.categoryColor }}>
                Limite mensal
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-base font-medium text-[var(--gray-400)]">R$</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={e => { setAmount(e.target.value); setError('') }}
                  placeholder="0,00"
                  autoFocus
                  className="flex-1 bg-transparent outline-none text-4xl font-bold font-[var(--font-mono)] placeholder:text-[var(--gray-200)] min-w-0 text-[var(--gray-900)]"
                  disabled={loading || deleting}
                />
              </div>
              {error && <p className="text-xs text-[var(--status-expense)] mt-1.5">{error}</p>}
            </div>
          </form>
        </div>

        <div
          className="shrink-0 px-6 pb-6 pt-4 space-y-2"
          style={{ borderTop: '1px solid rgba(200,200,224,0.35)', background: 'rgba(255,255,255,0.25)' }}
        >
          <button
            type="submit"
            form="budget-form"
            disabled={loading || deleting}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition-all duration-200 disabled:opacity-60 shadow-sm"
            style={{ background: 'var(--status-income)' }}
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : 'Salvar orçamento'}
          </button>

          {isEdit && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading || deleting}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-[var(--status-expense)] hover:bg-[rgba(224,122,95,0.10)] transition-colors disabled:opacity-60"
            >
              {deleting ? <Loader2 size={16} className="animate-spin" /> : <><Trash2 size={15} /> Remover orçamento</>}
            </button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
