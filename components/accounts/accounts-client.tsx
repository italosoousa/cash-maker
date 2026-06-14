'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Plus, Landmark } from 'lucide-react'
import { toast } from 'sonner'
import { NetWorthCard } from '@/components/accounts/net-worth-card'
import { NetWorthChart } from '@/components/accounts/net-worth-chart'
import { AccountCard } from '@/components/accounts/account-card'
import { AccountFormSheet } from '@/components/accounts/account-form-sheet'
import { DeleteAccountDialog } from '@/components/accounts/delete-account-dialog'
import type { AccountData, NetWorthSummary } from '@/types'

export function AccountsClient() {
  const router = useRouter()

  const [accounts, setAccounts] = useState<AccountData[]>([])
  const [netWorth, setNetWorth] = useState<NetWorthSummary | null>(null)
  const [loading, setLoading]   = useState(true)

  const [formOpen, setFormOpen]   = useState(false)
  const [editing, setEditing]     = useState<AccountData | null>(null)
  const [deleting, setDeleting]   = useState<AccountData | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/accounts')
      if (!res.ok) throw new Error()
      const json = await res.json()
      setAccounts(json.data.accounts)
      setNetWorth(json.data.netWorth)
    } catch {
      toast.error('Erro ao carregar contas')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const activeAccounts = accounts.filter(a => a.isActive)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-space-grotesk)] font-bold text-[27px] tracking-[-0.02em] text-[var(--gray-900)] leading-tight">
            Contas
          </h1>
          <p className="text-[13px] text-[var(--gray-500)] mt-0.5">Suas contas e patrimônio líquido</p>
        </div>
        <button
          onClick={() => { setEditing(null); setFormOpen(true) }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--green-deep)] text-white text-[13px] font-semibold hover:bg-[#1B4332] transition-all shadow-[0_4px_16px_rgba(45,106,79,0.25)]"
        >
          <Plus size={15} />
          Adicionar conta
        </button>
      </div>

      {loading && !netWorth ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-[var(--gray-400)]" />
        </div>
      ) : (
        <div className="space-y-4">
          {netWorth && (
            <>
              <NetWorthCard netWorth={netWorth} />
              <NetWorthChart netWorth={netWorth.netWorth} />
            </>
          )}

          {activeAccounts.length === 0 ? (
            <div className="glass-card p-10 flex flex-col items-center gap-2 text-center">
              <Landmark size={32} strokeWidth={1.5} className="text-[var(--gray-300)]" />
              <p className="text-sm text-[var(--gray-500)]">Nenhuma conta cadastrada ainda.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeAccounts.map(account => (
                <AccountCard
                  key={account.id}
                  account={account}
                  onClick={a => router.push(`/transactions?accountId=${a.id}`)}
                  onEdit={a => { setEditing(a); setFormOpen(true) }}
                  onDelete={setDeleting}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <AccountFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        account={editing}
        onSuccess={load}
      />

      <DeleteAccountDialog
        account={deleting}
        onOpenChange={open => !open && setDeleting(null)}
        onSuccess={load}
      />
    </div>
  )
}
