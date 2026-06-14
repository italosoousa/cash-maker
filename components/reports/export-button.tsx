'use client'

import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ExportButtonProps {
  month: number
  year: number
}

export function ExportButton({ month, year }: ExportButtonProps) {
  const [loading, setLoading] = useState(false)

  async function handleExport() {
    setLoading(true)
    try {
      const res = await fetch(`/api/reports/export?month=${month}&year=${year}`)
      if (!res.ok) throw new Error('Falha ao exportar relatório')

      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href = url
      a.download = `cashmaker_${String(month).padStart(2, '0')}-${year}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button onClick={handleExport} disabled={loading} variant="outline" className="glass-card border-0 gap-2">
      {loading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
      Exportar CSV
    </Button>
  )
}
