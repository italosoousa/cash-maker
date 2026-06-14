'use client'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

interface PeriodSelectorProps {
  month: number
  year: number
  onChange: (month: number, year: number) => void
}

export function PeriodSelector({ month, year, onChange }: PeriodSelectorProps) {
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i)

  return (
    <div className="flex gap-2">
      <Select value={String(month)} onValueChange={v => onChange(Number(v), year)}>
        <SelectTrigger className="glass-card border-0 w-[150px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MONTHS.map((label, idx) => (
            <SelectItem key={idx} value={String(idx + 1)}>{label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={String(year)} onValueChange={v => onChange(month, Number(v))}>
        <SelectTrigger className="glass-card border-0 w-[100px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {years.map(y => (
            <SelectItem key={y} value={String(y)}>{y}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
