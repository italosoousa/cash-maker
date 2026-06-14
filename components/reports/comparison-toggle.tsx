'use client'

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ComparisonToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
}

export function ComparisonToggle({ checked, onChange }: ComparisonToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={cn(
        'glass-card border-0 flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-full transition-colors',
        checked ? 'text-[var(--status-income)]' : 'text-[var(--gray-500)]',
      )}
    >
      <span className={cn(
        'flex items-center justify-center w-4 h-4 rounded-full border-2 transition-colors shrink-0',
        checked ? 'bg-[var(--status-income)] border-[var(--status-income)]' : 'border-[var(--gray-300)]',
      )}>
        {checked && <Check size={10} className="text-white" />}
      </span>
      Comparar com período anterior
    </button>
  )
}
