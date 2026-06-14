'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AccountIcon, ACCOUNT_TYPE_LABELS } from '@/components/accounts/account-icon'
import { accountSchema, accountUpdateSchema } from '@/lib/validations/account'
import { cn } from '@/lib/utils'
import type { AccountData, AccountType } from '@/types'

const ACCOUNT_TYPES: AccountType[] = ['CHECKING', 'SAVINGS', 'CREDIT_CARD', 'WALLET', 'INVESTMENT']

const COLOR_OPTIONS = [
  '#52B788', '#2D6A4F', '#74C69D', '#1B4332',
  '#6B9E82', '#40916C', '#95D5B2', '#081C15',
  '#E07A5F', '#F2CC8F', '#81B29A', '#3D405B',
]

interface FormState {
  name: string
  type: AccountType
  balance: string
  creditLimit: string
  color: string
}

const EMPTY_FORM: FormState = {
  name:        '',
  type:        'CHECKING',
  balance:     '',
  creditLimit: '',
  color:       COLOR_OPTIONS[0],
}

interface AccountFormSheetProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  account?: AccountData | null
  onSuccess: () => void
}

export function AccountFormSheet({ open, onOpenChange, account, onSuccess }: AccountFormSheetProps) {
  const isEdit = !!account
  const [form, setForm]     = useState<FormState>(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setForm(
      account
        ? {
            name:        account.name,
            type:        account.type,
            balance:     String(account.balance),
            creditLimit: account.creditLimit != null ? String(account.creditLimit) : '',
            color:       account.color ?? COLOR_OPTIONS[0],
          }
        : EMPTY_FORM
    )
    setErrors({})
  }, [open, account])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm(p => ({ ...p, [key]: value }))
    setErrors(p => ({ ...p, [key]: '' }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const payload = {
      name:        form.name,
      type:        form.type,
      balance:     form.balance ? Number(form.balance.replace(',', '.')) : 0,
      creditLimit: form.type === 'CREDIT_CARD' && form.creditLimit
        ? Number(form.creditLimit.replace(',', '.'))
        : null,
      color: form.color,
    }

    const schema = isEdit ? accountUpdateSchema : accountSchema
    const parsed = schema.safeParse(payload)
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') fieldErrors[key] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    setLoading(true)
    try {
      const url    = isEdit ? `/api/accounts/${account!.id}` : '/api/accounts'
      const method = isEdit ? 'PATCH' : 'POST'
      const res    = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Erro ao salvar conta'); return }
      toast.success(isEdit ? 'Conta atualizada!' : 'Conta criada!')
      onOpenChange(false)
      onSuccess()
    } finally {
      setLoading(false)
    }
  }

  const balanceLabel = isEdit && form.type === 'INVESTMENT' ? 'Saldo atual' : 'Saldo inicial'

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="glass-sheet w-full sm:max-w-[420px] p-0 flex flex-col overflow-hidden rounded-l-3xl"
      >
        <div
          className="px-6 pt-6 pb-5 shrink-0"
          style={{ background: 'rgba(82,183,136,0.12)', borderBottom: '1px solid rgba(82,183,136,0.30)' }}
        >
          <SheetHeader className="mb-4 text-left">
            <SheetTitle className="text-lg font-bold text-[var(--gray-900)] font-[var(--font-space-grotesk)]">
              {isEdit ? 'Editar conta' : 'Nova conta'}
            </SheetTitle>
          </SheetHeader>

          <div className="flex items-center gap-3">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `${form.color}22`, color: form.color }}
            >
              <AccountIcon type={form.type} size={18} />
            </span>
            <p className="font-semibold text-[var(--gray-900)]">{form.name || 'Nova conta'}</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <form id="account-form" onSubmit={handleSubmit} className="px-6 py-5 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label className="auth-label">Nome</label>
              <input
                type="text"
                value={form.name}
                onChange={e => set('name', e.target.value)}
                placeholder="Ex: Nubank, Carteira..."
                className="auth-input"
                disabled={loading}
                maxLength={80}
              />
              {errors.name && <p className="text-xs text-[var(--status-expense)]">{errors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="auth-label">Tipo</label>
              <select
                value={form.type}
                onChange={e => set('type', e.target.value as AccountType)}
                className="auth-input"
                disabled={loading}
              >
                {ACCOUNT_TYPES.map(t => (
                  <option key={t} value={t}>{ACCOUNT_TYPE_LABELS[t]}</option>
                ))}
              </select>
              {errors.type && <p className="text-xs text-[var(--status-expense)]">{errors.type}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="auth-label">{balanceLabel}</label>
              <div className="flex items-baseline gap-1.5 rounded-xl px-3.5 py-2.5 bg-white/70 border border-[rgba(200,200,224,0.5)]">
                <span className="text-sm text-[var(--gray-400)]">R$</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={form.balance}
                  onChange={e => set('balance', e.target.value)}
                  placeholder="0,00"
                  className="flex-1 bg-transparent outline-none text-sm text-[var(--gray-900)] min-w-0"
                  disabled={loading}
                />
              </div>
              {errors.balance && <p className="text-xs text-[var(--status-expense)]">{errors.balance}</p>}
            </div>

            {form.type === 'CREDIT_CARD' && (
              <div className="space-y-1.5">
                <label className="auth-label">Limite de crédito</label>
                <div className="flex items-baseline gap-1.5 rounded-xl px-3.5 py-2.5 bg-white/70 border border-[rgba(200,200,224,0.5)]">
                  <span className="text-sm text-[var(--gray-400)]">R$</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={form.creditLimit}
                    onChange={e => set('creditLimit', e.target.value)}
                    placeholder="0,00"
                    className="flex-1 bg-transparent outline-none text-sm text-[var(--gray-900)] min-w-0"
                    disabled={loading}
                  />
                </div>
                {errors.creditLimit && <p className="text-xs text-[var(--status-expense)]">{errors.creditLimit}</p>}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="auth-label">Cor</label>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => set('color', c)}
                    className={cn(
                      'w-7 h-7 rounded-full border-2 transition-all',
                      form.color === c ? 'border-[var(--gray-900)] scale-110' : 'border-transparent',
                    )}
                    style={{ background: c }}
                    aria-label={c}
                  />
                ))}
              </div>
              {errors.color && <p className="text-xs text-[var(--status-expense)]">{errors.color}</p>}
            </div>
          </form>
        </div>

        <div
          className="shrink-0 px-6 pb-6 pt-4"
          style={{ borderTop: '1px solid rgba(200,200,224,0.35)', background: 'rgba(255,255,255,0.25)' }}
        >
          <button
            type="submit"
            form="account-form"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition-all duration-200 disabled:opacity-60 shadow-sm"
            style={{ background: 'var(--status-income)' }}
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : isEdit ? 'Salvar alterações' : 'Criar conta'}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
