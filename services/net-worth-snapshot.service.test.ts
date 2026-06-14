import { mockDeep, mockReset, type DeepMockProxy } from 'jest-mock-extended'
import type { PrismaClient } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { netWorthSnapshotService } from '@/services/net-worth-snapshot.service'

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

describe('netWorthSnapshotService.upsertCurrentMonth', () => {
  it('upserts the snapshot for the current month/year in BRT with assets/liabilities/netWorth from accountService.getNetWorth', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-1', type: 'CHECKING',    balance: 1000 }),
      account({ id: 'acc-2', type: 'CREDIT_CARD', balance: -300, creditLimit: 1000 }),
    ])
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([])
    prismaMock.netWorthSnapshot.upsert.mockResolvedValue({} as Awaited<ReturnType<typeof prisma.netWorthSnapshot.upsert>>)

    // 2026-01-15T02:00:00Z → 2026-01-14 23:00 BRT (UTC-3)
    const now = new Date('2026-01-15T02:00:00Z')

    await netWorthSnapshotService.upsertCurrentMonth('user-1', now)

    expect(prismaMock.netWorthSnapshot.upsert).toHaveBeenCalledWith({
      where:  { userId_month_year: { userId: 'user-1', month: 1, year: 2026 } },
      create: { userId: 'user-1', month: 1, year: 2026, assets: 1000, liabilities: 300, netWorth: 700 },
      update: { assets: 1000, liabilities: 300, netWorth: 700 },
    })
  })

  it('a second call for the same user/month/year updates instead of duplicating', async () => {
    prismaMock.account.findMany.mockResolvedValue([
      account({ id: 'acc-1', type: 'CHECKING', balance: 1000 }),
    ])
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([])
    prismaMock.netWorthSnapshot.upsert.mockResolvedValue({} as Awaited<ReturnType<typeof prisma.netWorthSnapshot.upsert>>)

    const now = new Date('2026-01-15T02:00:00Z')

    await netWorthSnapshotService.upsertCurrentMonth('user-1', now)
    await netWorthSnapshotService.upsertCurrentMonth('user-1', now)

    expect(prismaMock.netWorthSnapshot.upsert).toHaveBeenCalledTimes(2)
    expect(prismaMock.netWorthSnapshot.upsert).toHaveBeenLastCalledWith({
      where:  { userId_month_year: { userId: 'user-1', month: 1, year: 2026 } },
      create: { userId: 'user-1', month: 1, year: 2026, assets: 1000, liabilities: 0, netWorth: 1000 },
      update: { assets: 1000, liabilities: 0, netWorth: 1000 },
    })
  })
})

describe('netWorthSnapshotService.runMonthlySnapshot', () => {
  it('processes every userId with at least one active account and reports the totals (FR-015)', async () => {
    prismaMock.account.findMany
      .mockResolvedValueOnce([{ userId: 'user-1' }, { userId: 'user-2' }] as unknown as Awaited<ReturnType<typeof prisma.account.findMany>>)
      .mockResolvedValueOnce([account({ id: 'acc-1', type: 'CHECKING', balance: 1000 })])
      .mockResolvedValueOnce([account({ id: 'acc-2', type: 'SAVINGS', balance: 500, userId: 'user-2' })])
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([])
    prismaMock.netWorthSnapshot.upsert.mockResolvedValue({} as Awaited<ReturnType<typeof prisma.netWorthSnapshot.upsert>>)

    const now = new Date('2026-02-01T03:01:00Z') // 00:01 BRT, dia 1

    const result = await netWorthSnapshotService.runMonthlySnapshot(now)

    expect(prismaMock.account.findMany).toHaveBeenNthCalledWith(1, {
      where:    { isActive: true },
      distinct: ['userId'],
      select:   { userId: true },
    })
    expect(prismaMock.netWorthSnapshot.upsert).toHaveBeenCalledTimes(2)
    expect(prismaMock.netWorthSnapshot.upsert).toHaveBeenNthCalledWith(1, {
      where:  { userId_month_year: { userId: 'user-1', month: 2, year: 2026 } },
      create: { userId: 'user-1', month: 2, year: 2026, assets: 1000, liabilities: 0, netWorth: 1000 },
      update: { assets: 1000, liabilities: 0, netWorth: 1000 },
    })
    expect(prismaMock.netWorthSnapshot.upsert).toHaveBeenNthCalledWith(2, {
      where:  { userId_month_year: { userId: 'user-2', month: 2, year: 2026 } },
      create: { userId: 'user-2', month: 2, year: 2026, assets: 500, liabilities: 0, netWorth: 500 },
      update: { assets: 500, liabilities: 0, netWorth: 500 },
    })
    expect(result).toEqual({ processed: 2, errors: [], total: 2 })
  })

  it('users without any active account do not generate a snapshot', async () => {
    prismaMock.account.findMany.mockResolvedValueOnce([] as unknown as Awaited<ReturnType<typeof prisma.account.findMany>>)

    const result = await netWorthSnapshotService.runMonthlySnapshot(new Date('2026-02-01T03:01:00Z'))

    expect(prismaMock.account.findMany).toHaveBeenCalledWith({
      where:    { isActive: true },
      distinct: ['userId'],
      select:   { userId: true },
    })
    expect(prismaMock.netWorthSnapshot.upsert).not.toHaveBeenCalled()
    expect(result).toEqual({ processed: 0, errors: [], total: 0 })
  })
})

describe('netWorthSnapshotService.listHistory', () => {
  it('returns snapshots ordered by year then month ASC, filtered by userId', async () => {
    prismaMock.netWorthSnapshot.findMany.mockResolvedValue([
      { month: 1, year: 2026, assets: { toString: () => '12000.00' }, liabilities: { toString: () => '300.00' }, netWorth: { toString: () => '11700.00' } },
      { month: 2, year: 2026, assets: { toString: () => '12500.00' }, liabilities: { toString: () => '480.00' }, netWorth: { toString: () => '12020.00' } },
    ] as unknown as Awaited<ReturnType<typeof prisma.netWorthSnapshot.findMany>>)

    const result = await netWorthSnapshotService.listHistory('user-1')

    expect(prismaMock.netWorthSnapshot.findMany).toHaveBeenCalledWith({
      where:   { userId: 'user-1' },
      orderBy: [{ year: 'asc' }, { month: 'asc' }],
    })
    expect(result).toEqual([
      { month: 1, year: 2026, assets: 12000, liabilities: 300, netWorth: 11700 },
      { month: 2, year: 2026, assets: 12500, liabilities: 480, netWorth: 12020 },
    ])
  })
})
