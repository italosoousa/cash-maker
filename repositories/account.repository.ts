import { prisma } from '@/lib/prisma'
import type { AccountInput, AccountUpdateInput } from '@/lib/validations/account'

export interface AccountBalanceParts {
  income: number
  expense: number
  transferOut: number
  transferIn: number
}

export const accountRepository = {
  findAllByUser(userId: string) {
    return prisma.account.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    })
  },

  findById(id: string, userId: string) {
    return prisma.account.findFirst({ where: { id, userId } })
  },

  create(data: AccountInput & { userId: string }) {
    return prisma.account.create({ data })
  },

  update(id: string, userId: string, data: AccountUpdateInput) {
    return prisma.account.update({ where: { id, userId }, data })
  },

  delete(id: string, userId: string) {
    return prisma.account.delete({ where: { id, userId } })
  },

  countTransactions(id: string, userId: string) {
    return prisma.transaction.count({
      where: { userId, OR: [{ accountId: id }, { toAccountId: id }] },
    })
  },

  async getBalancesByAccount(userId: string, accountIds: string[]) {
    const balances = new Map<string, AccountBalanceParts>()
    for (const id of accountIds) {
      balances.set(id, { income: 0, expense: 0, transferOut: 0, transferIn: 0 })
    }
    if (accountIds.length === 0) return balances

    const [byAccount, transfersIn] = await Promise.all([
      prisma.transaction.groupBy({
        by:    ['accountId', 'type'],
        where: { userId, deletedAt: null, accountId: { in: accountIds } },
        _sum:  { amount: true },
      }),
      prisma.transaction.groupBy({
        by:    ['toAccountId'],
        where: { userId, deletedAt: null, toAccountId: { in: accountIds }, type: 'TRANSFER' },
        _sum:  { amount: true },
      }),
    ])

    for (const row of byAccount) {
      if (!row.accountId) continue
      const entry = balances.get(row.accountId)
      if (!entry) continue
      const value = Number(row._sum.amount ?? 0)
      if (row.type === 'INCOME')       entry.income = value
      else if (row.type === 'EXPENSE') entry.expense = value
      else if (row.type === 'TRANSFER') entry.transferOut = value
    }

    for (const row of transfersIn) {
      if (!row.toAccountId) continue
      const entry = balances.get(row.toAccountId)
      if (!entry) continue
      entry.transferIn = Number(row._sum.amount ?? 0)
    }

    return balances
  },
}
