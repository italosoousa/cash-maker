import { accountRepository, type AccountBalanceParts } from '@/repositories/account.repository'
import type { AccountInput, AccountUpdateInput } from '@/lib/validations/account'
import type { AccountData, NetWorthSummary } from '@/types'
import { NotFound, Conflict } from '@/lib/errors'

function computeBalance(base: number, parts: AccountBalanceParts) {
  return base + parts.income - parts.expense - parts.transferOut + parts.transferIn
}

export const accountService = {
  async list(userId: string): Promise<{ accounts: AccountData[] }> {
    const accounts = await accountRepository.findAllByUser(userId)
    const balances = await accountRepository.getBalancesByAccount(userId, accounts.map(a => a.id))

    const data: AccountData[] = accounts.map(account => {
      const base    = Number(account.balance)
      const parts   = balances.get(account.id) ?? { income: 0, expense: 0, transferOut: 0, transferIn: 0 }
      const balance = computeBalance(base, parts)
      const creditLimit = account.creditLimit != null ? Number(account.creditLimit) : null

      let availableLimit: number | null = null
      if (account.type === 'CREDIT_CARD' && creditLimit != null) {
        availableLimit = creditLimit - Math.max(0, -balance)
      }

      return {
        id:        account.id,
        name:      account.name,
        type:      account.type,
        color:     account.color,
        isActive:  account.isActive,
        balance,
        creditLimit,
        availableLimit,
      }
    })

    return { accounts: data }
  },

  async getNetWorth(userId: string): Promise<NetWorthSummary> {
    const { accounts } = await this.list(userId)

    let assets = 0
    let liabilities = 0

    for (const account of accounts) {
      if (!account.isActive) continue
      if (account.type === 'CREDIT_CARD') {
        liabilities += Math.max(0, -account.balance)
      } else {
        assets += account.balance
      }
    }

    return { assets, liabilities, netWorth: assets - liabilities }
  },

  create(userId: string, data: AccountInput) {
    return accountRepository.create({ ...data, userId })
  },

  async update(userId: string, id: string, data: AccountUpdateInput) {
    const account = await accountRepository.findById(id, userId)
    if (!account) throw NotFound('Conta não encontrada')
    return accountRepository.update(id, userId, data)
  },

  async delete(userId: string, id: string) {
    const account = await accountRepository.findById(id, userId)
    if (!account) throw NotFound('Conta não encontrada')

    const count = await accountRepository.countTransactions(id, userId)
    if (count > 0) throw Conflict('Conta possui transações vinculadas. Desative-a em vez de excluir.')

    return accountRepository.delete(id, userId)
  },

  async assertAccountsBelongToUser(userId: string, accountIds: (string | null | undefined)[]) {
    const ids = [...new Set(accountIds.filter((id): id is string => !!id))]
    if (ids.length === 0) return

    const accounts = await accountRepository.findAllByUser(userId)
    const ownedIds = new Set(accounts.map(a => a.id))

    for (const id of ids) {
      if (!ownedIds.has(id)) throw NotFound('Conta não encontrada')
    }
  },
}
