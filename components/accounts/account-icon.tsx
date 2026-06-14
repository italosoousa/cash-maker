import { Landmark, PiggyBank, CreditCard, Wallet, TrendingUp, type LucideIcon } from 'lucide-react'
import type { AccountType } from '@/types'

export const ACCOUNT_TYPE_ICONS: Record<AccountType, LucideIcon> = {
  CHECKING:    Landmark,
  SAVINGS:     PiggyBank,
  CREDIT_CARD: CreditCard,
  WALLET:      Wallet,
  INVESTMENT:  TrendingUp,
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CHECKING:    'Conta Corrente',
  SAVINGS:     'Conta Poupança',
  CREDIT_CARD: 'Cartão de Crédito',
  WALLET:      'Carteira',
  INVESTMENT:  'Investimento',
}

interface AccountIconProps {
  type: AccountType
  size?: number
  className?: string
}

export function AccountIcon({ type, size = 16, className }: AccountIconProps) {
  const Icon = ACCOUNT_TYPE_ICONS[type]
  return <Icon size={size} className={className} />
}
