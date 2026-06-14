'use client'

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import type { DotItemDotProps } from 'recharts'
import type { TrendPoint } from '@/types'

interface BalanceTrendChartProps {
  data: TrendPoint[]
}

function formatBRL(value: number) {
  return 'R$ ' + new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

function CustomTooltip({ active, payload, label }: {
  active?:  boolean
  payload?: { value: number }[]
  label?:   string
}) {
  if (!active || !payload?.length) return null
  const value = payload[0].value
  const color = value >= 0 ? 'var(--status-income)' : 'var(--status-expense)'

  return (
    <div className="glass-card px-4 py-3 text-sm shadow-[0_16px_40px_rgba(26,26,46,0.12)]">
      <p className="font-semibold text-[var(--gray-900)] mb-1">{label}</p>
      <span className="font-[var(--font-mono)] font-semibold" style={{ color }}>
        {formatBRL(value)}
      </span>
    </div>
  )
}

function renderBalanceDot({ cx, cy, value }: DotItemDotProps) {
  if (cx === undefined || cy === undefined) return <></>
  const color = Number(value) >= 0 ? 'var(--status-income)' : 'var(--status-expense)'
  return <circle cx={cx} cy={cy} r={4} fill={color} stroke="#fff" strokeWidth={1.5} />
}

export function BalanceTrendChart({ data }: BalanceTrendChartProps) {
  return (
    <div className="glass-card p-5 flex flex-col gap-4">
      <div>
        <h3 className="text-sm font-semibold text-[var(--gray-900)]">Evolução do Saldo</h3>
        <p className="text-xs text-[var(--gray-500)] mt-0.5">Últimos {data.length} meses</p>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data}>
          <CartesianGrid vertical={false} stroke="var(--gray-300)" strokeOpacity={0.6} strokeDasharray="4 4" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: 'var(--gray-500)', fontFamily: 'var(--font-inter)' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: 'var(--gray-500)', fontFamily: 'var(--font-inter)' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={v => v === 0 ? '0' : (Math.abs(v) >= 1000 ? (v / 1000).toFixed(0) + 'k' : v)}
            width={36}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ stroke: 'var(--gray-300)', strokeDasharray: '4 4' }}
          />
          <Line
            type="monotone"
            dataKey="balance"
            name="Saldo"
            stroke="var(--gray-900)"
            strokeWidth={2}
            dot={renderBalanceDot}
            activeDot={{ r: 5 }}
            animationDuration={600}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
