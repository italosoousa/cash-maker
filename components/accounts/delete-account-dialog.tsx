'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog'
import type { AccountData } from '@/types'

interface DeleteAccountDialogProps {
  account: AccountData | null
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function DeleteAccountDialog({ account, onOpenChange, onSuccess }: DeleteAccountDialogProps) {
  const [loading, setLoading]   = useState(false)
  const [conflict, setConflict] = useState<string | null>(null)

  useEffect(() => {
    setConflict(null)
  }, [account])

  async function handleDelete() {
    if (!account) return
    setLoading(true)
    try {
      const res  = await fetch(`/api/accounts/${account.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (res.status === 409) {
        setConflict(json.error ?? 'Conta possui transações vinculadas.')
        return
      }
      if (!res.ok) { toast.error(json.error ?? 'Erro ao excluir conta'); return }
      toast.success('Conta excluída!')
      onOpenChange(false)
      onSuccess()
    } finally {
      setLoading(false)
    }
  }

  async function handleDeactivate() {
    if (!account) return
    setLoading(true)
    try {
      const res = await fetch(`/api/accounts/${account.id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ isActive: false }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Erro ao desativar conta'); return }
      toast.success('Conta desativada!')
      onOpenChange(false)
      onSuccess()
    } finally {
      setLoading(false)
    }
  }

  return (
    <AlertDialog open={!!account} onOpenChange={open => !open && onOpenChange(false)}>
      <AlertDialogContent className="rounded-3xl border border-[rgba(200,200,224,0.5)] bg-[rgba(244,244,250,0.97)] backdrop-blur-[20px]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[var(--gray-900)]">
            {conflict ? 'Não é possível excluir' : 'Excluir conta?'}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[var(--gray-500)]">
            {conflict
              ? `${conflict} Você pode desativar a conta — ela deixará de aparecer no grid, mas o histórico de transações é preservado.`
              : 'Esta ação não pode ser desfeita. A conta será removida permanentemente.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-xl">Cancelar</AlertDialogCancel>
          {conflict ? (
            <AlertDialogAction
              onClick={handleDeactivate}
              disabled={loading}
              className="rounded-xl bg-[var(--status-income)] hover:opacity-90 text-white border-0"
            >
              {loading ? 'Desativando...' : 'Desativar conta'}
            </AlertDialogAction>
          ) : (
            <AlertDialogAction
              onClick={handleDelete}
              disabled={loading}
              className="rounded-xl bg-[var(--status-expense)] hover:opacity-90 text-white border-0"
            >
              {loading ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
