import { mockDeep, mockReset, type DeepMockProxy } from 'jest-mock-extended'
import type { PrismaClient } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { accountService } from '@/services/account.service'

jest.mock('@/lib/prisma', () => ({
  prisma: mockDeep<PrismaClient>(),
}))

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>

beforeEach(() => {
  mockReset(prismaMock)
})

type AccountRow = Awaited<ReturnType<typeof prisma.account.findMany>>[number]

type AccountOverrides = Omit<Partial<AccountRow>, 'balance' | 'creditLimit'> & {
  id: string
  type: AccountRow['type']
  balance?: number
  creditLimit?: number | null
}

function account({ balance, creditLimit, ...overrides }: AccountOverrides): AccountRow {
  return {
    name:        'Conta',
    color:       null,
    isActive:    true,
    userId:      'user-1',
    createdAt:   new Date('2026-01-01'),
    updatedAt:   new Date('2026-01-01'),
    balance:     (balance ?? 0) as unknown as AccountRow['balance'],
    creditLimit: (creditLimit ?? null) as unknown as AccountRow['creditLimit'],
    ...overrides,
  } as AccountRow
}

describe('accountService.list', () => {
  it('computes balance as balance-base + income - expense for a CHECKING account', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-checking', type: 'CHECKING', balance: 1000 }),
    ])
    ;(prismaMock.transaction.groupBy as any)
      .mockResolvedValueOnce([
        { accountId: 'acc-checking', type: 'INCOME',  _sum: { amount: 500 } },
        { accountId: 'acc-checking', type: 'EXPENSE', _sum: { amount: 200 } },
      ])
      .mockResolvedValueOnce([])

    const { accounts } = await accountService.list('user-1')

    expect(prismaMock.account.findMany).toHaveBeenCalledWith({
      where:   { userId: 'user-1' },
      orderBy: { createdAt: 'asc' },
    })
    expect(accounts).toHaveLength(1)
    expect(accounts[0].balance).toBe(1300)
  })

  it('computes availableLimit = creditLimit - max(0, -balance) for a CREDIT_CARD with a bill', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-cc', type: 'CREDIT_CARD', balance: -480, creditLimit: 2000 }),
    ])
    ;(prismaMock.transaction.groupBy as any)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])

    const { accounts } = await accountService.list('user-1')

    expect(accounts[0].balance).toBe(-480)
    expect(accounts[0].availableLimit).toBe(1520)
  })

  it('returns availableLimit = null when the CREDIT_CARD has no creditLimit set', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-cc', type: 'CREDIT_CARD', balance: -480, creditLimit: null }),
    ])
    ;(prismaMock.transaction.groupBy as any)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])

    const { accounts } = await accountService.list('user-1')

    expect(accounts[0].availableLimit).toBeNull()
  })

  it('returns availableLimit = creditLimit when the CREDIT_CARD is "ahead" (positive balance / no bill)', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-cc', type: 'CREDIT_CARD', balance: 50, creditLimit: 1000 }),
    ])
    ;(prismaMock.transaction.groupBy as any)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])

    const { accounts } = await accountService.list('user-1')

    expect(accounts[0].balance).toBe(50)
    expect(accounts[0].availableLimit).toBe(1000)
  })

  it('reflects a manually updated balance for an INVESTMENT account', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-inv', type: 'INVESTMENT', balance: 12500 }),
    ])
    ;(prismaMock.transaction.groupBy as any)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])

    const { accounts } = await accountService.list('user-1')

    expect(accounts[0].balance).toBe(12500)
  })
})

describe('accountService.getNetWorth', () => {
  it('computes assets, liabilities and netWorth from active accounts', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-checking', type: 'CHECKING', balance: 3000 }),
      account({ id: 'acc-savings',  type: 'SAVINGS',  balance: 2000 }),
      account({ id: 'acc-cc',       type: 'CREDIT_CARD', balance: -480, creditLimit: 2000 }),
    ])
    ;(prismaMock.transaction.groupBy as any)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])

    const netWorth = await accountService.getNetWorth('user-1')

    expect(netWorth).toEqual({ assets: 5000, liabilities: 480, netWorth: 4520 })
  })

  it('excludes inactive accounts from netWorth but keeps them in list', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-checking', type: 'CHECKING', balance: 3000 }),
      account({ id: 'acc-old',      type: 'SAVINGS',  balance: 5000, isActive: false }),
    ])
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([])

    const { accounts } = await accountService.list('user-1')
    const netWorth = await accountService.getNetWorth('user-1')

    expect(accounts.find(a => a.id === 'acc-old')).toBeDefined()
    expect(netWorth).toEqual({ assets: 3000, liabilities: 0, netWorth: 3000 })
  })

  it('keeps netWorth unchanged by a TRANSFER between two active accounts (FR-012)', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-1', type: 'CHECKING', balance: 1000 }),
      account({ id: 'acc-2', type: 'SAVINGS',  balance: 500 }),
    ])
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([])

    const netWorth = await accountService.getNetWorth('user-1')

    expect(netWorth).toEqual({ assets: 1500, liabilities: 0, netWorth: 1500 })
  })
})

describe('accountService.list — transferências entre contas', () => {
  it('debits the origin account (transferOut) and credits the destination account (transferIn) for a TRANSFER', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-1', type: 'CHECKING', balance: 1000 }),
      account({ id: 'acc-2', type: 'SAVINGS',  balance: 500 }),
    ])
    ;(prismaMock.transaction.groupBy as any)
      .mockResolvedValueOnce([
        { accountId: 'acc-1', type: 'TRANSFER', _sum: { amount: 500 } },
      ])
      .mockResolvedValueOnce([
        { toAccountId: 'acc-2', _sum: { amount: 500 } },
      ])

    const { accounts } = await accountService.list('user-1')

    expect(accounts.find(a => a.id === 'acc-1')?.balance).toBe(500)
    expect(accounts.find(a => a.id === 'acc-2')?.balance).toBe(1000)
  })
})

describe('accountService.assertAccountsBelongToUser', () => {
  it('does nothing when all ids belong to the user', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-1', type: 'CHECKING' }),
      account({ id: 'acc-2', type: 'SAVINGS' }),
    ])

    await expect(
      accountService.assertAccountsBelongToUser('user-1', ['acc-1', 'acc-2']),
    ).resolves.toBeUndefined()
  })

  it('throws "Conta não encontrada" when an id does not belong to the user (RN03)', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-1', type: 'CHECKING' }),
    ])

    await expect(
      accountService.assertAccountsBelongToUser('user-1', ['acc-1', 'acc-of-another-user']),
    ).rejects.toThrow('Conta não encontrada')
  })

  it('ignores null/undefined ids', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-1', type: 'CHECKING' }),
    ])

    await expect(
      accountService.assertAccountsBelongToUser('user-1', [null, undefined]),
    ).resolves.toBeUndefined()
    expect(prismaMock.account.findMany).not.toHaveBeenCalled()
  })
})

describe('accountService.update', () => {
  it('throws "Conta não encontrada" when the account does not belong to the user (RN03)', async () => {
    prismaMock.account.findFirst.mockResolvedValue(null)

    await expect(
      accountService.update('user-1', 'acc-of-another-user', { name: 'Nova' }),
    ).rejects.toThrow('Conta não encontrada')

    expect(prismaMock.account.update).not.toHaveBeenCalled()
  })

  it('updates the account when it belongs to the user', async () => {
    prismaMock.account.findFirst.mockResolvedValue(account({ id: 'acc-inv', type: 'INVESTMENT' }))
    prismaMock.account.update.mockResolvedValue(account({ id: 'acc-inv', type: 'INVESTMENT', balance: 13000 }))

    await accountService.update('user-1', 'acc-inv', { balance: 13000 })

    expect(prismaMock.account.findFirst).toHaveBeenCalledWith({ where: { id: 'acc-inv', userId: 'user-1' } })
    expect(prismaMock.account.update).toHaveBeenCalledWith({
      where: { id: 'acc-inv', userId: 'user-1' },
      data:  { balance: 13000 },
    })
  })
})

describe('accountService.delete', () => {
  it('throws when the account has linked transactions', async () => {
    prismaMock.account.findFirst.mockResolvedValue(account({ id: 'acc-checking', type: 'CHECKING' }))
    prismaMock.transaction.count.mockResolvedValue(3)

    await expect(accountService.delete('user-1', 'acc-checking')).rejects.toThrow(
      'Conta possui transações vinculadas. Desative-a em vez de excluir.',
    )
    expect(prismaMock.account.delete).not.toHaveBeenCalled()
  })

  it('deletes the account when it has no linked transactions', async () => {
    prismaMock.account.findFirst.mockResolvedValue(account({ id: 'acc-checking', type: 'CHECKING' }))
    prismaMock.transaction.count.mockResolvedValue(0)
    prismaMock.account.delete.mockResolvedValue(account({ id: 'acc-checking', type: 'CHECKING' }))

    await accountService.delete('user-1', 'acc-checking')

    expect(prismaMock.transaction.count).toHaveBeenCalledWith({
      where: { userId: 'user-1', OR: [{ accountId: 'acc-checking' }, { toAccountId: 'acc-checking' }] },
    })
    expect(prismaMock.account.delete).toHaveBeenCalledWith({ where: { id: 'acc-checking', userId: 'user-1' } })
  })

  it('throws "Conta não encontrada" when the account does not belong to the user (RN03)', async () => {
    prismaMock.account.findFirst.mockResolvedValue(null)

    await expect(accountService.delete('user-1', 'acc-of-another-user')).rejects.toThrow('Conta não encontrada')
    expect(prismaMock.transaction.count).not.toHaveBeenCalled()
  })
})
