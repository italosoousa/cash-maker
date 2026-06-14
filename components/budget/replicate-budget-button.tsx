'use client'

import { useState } from 'react'
import { Copy, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface ReplicateBudgetButtonProps {
  month: number
  year: number
  onReplicated: () => void
}

export function ReplicateBudgetButton({ month, year, onReplicated }: ReplicateBudgetButtonProps) {
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      const res = await fetch('/api/budget/replicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, year }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Erro ao replicar orçamento'); return }

      const replicated = json.data?.replicated ?? 0
      if (replicated === 0) {
        toast.info('Nenhum orçamento para replicar')
      } else {
        toast.success(`${replicated} orçamento${replicated > 1 ? 's' : ''} replicado${replicated > 1 ? 's' : ''} do mês anterior!`)
        onReplicated()
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--gray-700)] bg-[rgba(255,255,255,0.55)] border border-[rgba(200,200,224,0.5)] hover:bg-[rgba(255,255,255,0.8)] transition-colors disabled:opacity-60"
    >
      {loading ? <Loader2 size={14} className="animate-spin" /> : <Copy size={14} />}
      Replicar orçamento do mês anterior
    </button>
  )
}
