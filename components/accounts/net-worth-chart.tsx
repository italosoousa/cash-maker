'use client'

import { useEffect, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { TrendingUp } from 'lucide-react'
import type { NetWorthSnapshotData } from '@/types'

interface NetWorthChartProps {
  netWorth: number
}

interface ChartPoint {
  label: string
  value: number
}

const MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

function monthLabel(month: number, year: number) {
  return `${MONTH_LABELS[month - 1]}/${String(year).slice(2)}`
}

function fmt(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
}

/** Combina o histórico de snapshots com um ponto "Atual" calculado em tempo real (FR-016) */
function buildChartData(snapshots: NetWorthSnapshotData[], netWorth: number): ChartPoint[] {
  const [currentYear, currentMonth] = new Date()
    .toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
    .split('-')
    .map(Number)

  const points = snapshots.map(s => ({ label: monthLabel(s.month, s.year), value: s.netWorth }))

  const last = snapshots[snapshots.length - 1]
  if (last && last.month === currentMonth && last.year === currentYear) {
    points[points.length - 1] = { label: monthLabel(currentMonth, currentYear), value: netWorth }
  } else {
    points.push({ label: 'Atual', value: netWorth })
  }

  return points
}

export function NetWorthChart({ netWorth }: NetWorthChartProps) {
  const [snapshots, setSnapshots] = useState<NetWorthSnapshotData[] | null>(null)
  const [error, setError]         = useState(false)

  useEffect(() => {
    fetch('/api/accounts/net-worth/snapshots')
      .then(r => {
        if (!r.ok) throw new Error()
        return r.json()
      })
      .then(j => setSnapshots(j.data ?? []))
      .catch(() => setError(true))
  }, [])

  const chartData = snapshots ? buildChartData(snapshots, netWorth) : null

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[13px] font-semibold text-[var(--gray-900)]">Evolução do patrimônio líquido</h3>
        <span className="text-[10px] text-[var(--gray-400)] bg-[rgba(200,200,224,0.25)] px-2 py-0.5 rounded-full">
          Mensal
        </span>
      </div>

      {error ? (
        <div className="h-[140px] flex items-center justify-center text-center px-4">
          <p className="text-[12px] text-[var(--gray-400)]">
            Não foi possível carregar a evolução do patrimônio líquido. Tente novamente mais tarde.
          </p>
        </div>
      ) : chartData === null ? (
        <div className="h-[140px] flex items-center justify-center">
          <p className="text-[12px] text-[var(--gray-400)]">Carregando evolução...</p>
        </div>
      ) : chartData.length >= 2 ? (
        <ResponsiveContainer width="100%" height={140}>
          <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,200,224,0.3)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: 'var(--gray-400)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 9, fill: 'var(--gray-400)' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip
              contentStyle={{
                background: 'rgba(244,244,250,0.96)',
                border: '1px solid rgba(200,200,224,0.5)',
                borderRadius: 10,
                fontSize: 11,
                boxShadow: '0 4px 16px rgba(26,26,46,0.10)',
              }}
              formatter={(v) => [fmt(Number(v ?? 0)), 'Patrimônio líquido']}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="var(--green-deep)"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 4, fill: 'var(--green-deep)' }}
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-[140px] flex flex-col items-center justify-center text-center gap-2 px-4">
          <TrendingUp size={22} strokeWidth={1.5} className="text-[var(--gray-300)]" />
          <p className="text-[12px] text-[var(--gray-400)]">
            Ainda não há histórico suficiente — o gráfico mostrará a evolução do seu patrimônio
            líquido a partir dos próximos meses.
          </p>
        </div>
      )}
    </div>
  )
}
