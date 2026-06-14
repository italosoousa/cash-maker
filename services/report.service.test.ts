import { mockDeep, mockReset, type DeepMockProxy } from 'jest-mock-extended'
import type { PrismaClient } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { reportService } from '@/services/report.service'
import { currentMonthYearBRT, percentageChange } from '@/lib/utils'

jest.mock('@/lib/prisma', () => ({
  prisma: mockDeep<PrismaClient>(),
}))

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>

beforeEach(() => {
  mockReset(prismaMock)
})

function typeTotals(income: number, expense: number) {
  return [
    { type: 'INCOME',  _sum: { amount: income } },
    { type: 'EXPENSE', _sum: { amount: expense } },
  ]
}

describe('reportService.getMonthlyReport', () => {
  it('sums income, expense and balance for the period, filtering by userId and deletedAt: null (RN01/RN02/RN03)', async () => {
    ;(prismaMock.transaction.groupBy as any).mockImplementation((args: any) => {
      if (args.by.includes('categoryId')) return Promise.resolve([])
      return Promise.resolve(typeTotals(5000, 3200))
    })
    prismaMock.transaction.findMany.mockResolvedValue([] as any)

    const result = await reportService.getMonthlyReport('user-1', 6, 2026)

    expect(result.totalIncome.value).toBe(5000)
    expect(result.totalExpense.value).toBe(3200)
    expect(result.balance.value).toBe(1800)
    expect(result.isEmpty).toBe(false)

    expect(prismaMock.transaction.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ userId: 'user-1', deletedAt: null }),
    }))
  })

  it('computes savingsRate as (income - expense) / income * 100', async () => {
    ;(prismaMock.transaction.groupBy as any).mockImplementation((args: any) => {
      if (args.by.includes('categoryId')) return Promise.resolve([])
      return Promise.resolve(typeTotals(5000, 3000))
    })
    prismaMock.transaction.findMany.mockResolvedValue([] as any)

    const result = await reportService.getMonthlyReport('user-1', 6, 2026)

    expect(result.savingsRate).toEqual({ value: 40, previousValue: null, change: null })
  })

  it('returns savingsRate: null when totalIncome is 0', async () => {
    ;(prismaMock.transaction.groupBy as any).mockImplementation((args: any) => {
      if (args.by.includes('categoryId')) return Promise.resolve([])
      return Promise.resolve(typeTotals(0, 500))
    })
    prismaMock.transaction.findMany.mockResolvedValue([] as any)

    const result = await reportService.getMonthlyReport('user-1', 6, 2026)

    expect(result.savingsRate).toBeNull()
    expect(result.isEmpty).toBe(false)
  })

  it('sets isEmpty: true when there are no transactions in the period', async () => {
    ;(prismaMock.transaction.groupBy as any).mockImplementation((args: any) => {
      if (args.by.includes('categoryId')) return Promise.resolve([])
      return Promise.resolve(typeTotals(0, 0))
    })
    prismaMock.transaction.findMany.mockResolvedValue([] as any)

    const result = await reportService.getMonthlyReport('user-1', 6, 2026)

    expect(result.isEmpty).toBe(true)
    expect(result.totalIncome.value).toBe(0)
    expect(result.totalExpense.value).toBe(0)
  })

  it('returns topCategories ordered by total desc with percentage, transactionCount and averageTicket', async () => {
    ;(prismaMock.transaction.groupBy as any).mockImplementation((args: any) => {
      if (args.by.includes('categoryId')) {
        return Promise.resolve([
          { categoryId: 'cat-1', _sum: { amount: 200 }, _count: { _all: 2 } },
          { categoryId: 'cat-2', _sum: { amount: 800 }, _count: { _all: 4 } },
        ])
      }
      return Promise.resolve(typeTotals(0, 1000))
    })
    prismaMock.category.findMany.mockResolvedValue([
      { id: 'cat-1', name: 'Lazer',   icon: 'gamepad-2', color: '#111111' },
      { id: 'cat-2', name: 'Moradia', icon: 'home',      color: '#222222' },
    ] as any)
    prismaMock.transaction.findMany.mockResolvedValue([] as any)

    const result = await reportService.getMonthlyReport('user-1', 6, 2026)

    expect(result.topCategories).toEqual([
      { categoryId: 'cat-2', name: 'Moradia', icon: 'home',      color: '#222222', total: 800, percentage: 80, transactionCount: 4, averageTicket: 200 },
      { categoryId: 'cat-1', name: 'Lazer',   icon: 'gamepad-2', color: '#111111', total: 200, percentage: 20, transactionCount: 2, averageTicket: 100 },
    ])
  })

  it('returns topExpenses limited to 5, ordered by amount desc', async () => {
    ;(prismaMock.transaction.groupBy as any).mockImplementation((args: any) => {
      if (args.by.includes('categoryId')) return Promise.resolve([])
      return Promise.resolve(typeTotals(0, 1500))
    })
    prismaMock.transaction.findMany.mockResolvedValue([
      {
        id: 'tx-1', description: 'Aluguel', amount: 1500,
        date: new Date('2026-06-05T12:00:00Z'),
        category: { name: 'Moradia', color: '#222222' },
      },
    ] as any)

    const result = await reportService.getMonthlyReport('user-1', 6, 2026)

    expect(prismaMock.transaction.findMany).toHaveBeenCalledWith(expect.objectContaining({
      orderBy: { amount: 'desc' },
      take: 5,
    }))
    expect(result.topExpenses).toEqual([
      {
        id: 'tx-1', description: 'Aluguel', amount: 1500,
        date: new Date('2026-06-05T12:00:00Z').toISOString(),
        categoryName: 'Moradia', categoryColor: '#222222',
      },
    ])
  })
})

describe('reportService.getMonthlyReport — comparison (compare param)', () => {
  it('leaves previousValue and change null for all metrics when compare=false', async () => {
    ;(prismaMock.transaction.groupBy as any).mockImplementation((args: any) => {
      if (args.by.includes('categoryId')) return Promise.resolve([])
      return Promise.resolve(typeTotals(5000, 3000))
    })
    prismaMock.transaction.findMany.mockResolvedValue([] as any)

    const result = await reportService.getMonthlyReport('user-1', 6, 2026, false)

    expect(result.totalIncome).toEqual({ value: 5000, previousValue: null, change: null })
    expect(result.totalExpense).toEqual({ value: 3000, previousValue: null, change: null })
    expect(result.balance).toEqual({ value: 2000, previousValue: null, change: null })
    expect(result.savingsRate).toEqual({ value: 40, previousValue: null, change: null })
  })

  it('calculates change via percentageChange() against the previous month when compare=true', async () => {
    ;(prismaMock.transaction.groupBy as any).mockImplementation((args: any) => {
      if (args.by.includes('categoryId')) return Promise.resolve([])
      const gte: Date = args.where.date.gte
      if (gte.getUTCMonth() === 5) return Promise.resolve(typeTotals(5000, 3000)) // junho/2026
      return Promise.resolve(typeTotals(4000, 4000)) // maio/2026
    })
    prismaMock.transaction.findMany.mockResolvedValue([] as any)

    const result = await reportService.getMonthlyReport('user-1', 6, 2026, true)

    expect(result.totalIncome).toEqual({ value: 5000, previousValue: 4000, change: percentageChange(5000, 4000) })
    expect(result.totalExpense).toEqual({ value: 3000, previousValue: 4000, change: percentageChange(3000, 4000) })
    expect(result.balance).toEqual({ value: 2000, previousValue: 0, change: null })
  })

  it('sets change: null when previousValue is 0 and the current value is non-zero', async () => {
    ;(prismaMock.transaction.groupBy as any).mockImplementation((args: any) => {
      if (args.by.includes('categoryId')) return Promise.resolve([])
      const gte: Date = args.where.date.gte
      if (gte.getUTCMonth() === 5) return Promise.resolve(typeTotals(5000, 0)) // junho/2026
      return Promise.resolve(typeTotals(0, 0)) // maio/2026
    })
    prismaMock.transaction.findMany.mockResolvedValue([] as any)

    const result = await reportService.getMonthlyReport('user-1', 6, 2026, true)

    expect(result.totalIncome).toEqual({ value: 5000, previousValue: 0, change: null })
    expect(result.totalExpense).toEqual({ value: 0, previousValue: 0, change: 0 })
  })
})

describe('reportService.getTrend', () => {
  it('returns exactly `months` items in chronological ascending order', async () => {
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([])

    const result = await reportService.getTrend('user-1', 6)

    expect(result).toHaveLength(6)
    for (let i = 1; i < result.length; i++) {
      const prev = result[i - 1]
      const curr = result[i]
      if (prev.month === 12) {
        expect(curr.month).toBe(1)
        expect(curr.year).toBe(prev.year + 1)
      } else {
        expect(curr.month).toBe(prev.month + 1)
        expect(curr.year).toBe(prev.year)
      }
    }

    const last = result[result.length - 1]
    const current = currentMonthYearBRT()
    expect(last.month).toBe(current.month)
    expect(last.year).toBe(current.year)
  })

  it('returns income/expense/balance zeroed for months without transactions', async () => {
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([])

    const result = await reportService.getTrend('user-1', 3)

    result.forEach(point => {
      expect(point.income).toBe(0)
      expect(point.expense).toBe(0)
      expect(point.balance).toBe(0)
    })
  })
})

describe('reportService.exportTransactions', () => {
  it('generates CSV rows with ";" separator, BOM prefix and escaped fields', async () => {
    prismaMock.transaction.findMany.mockResolvedValue([
      {
        date: new Date('2026-06-05T12:00:00Z'),
        description: 'Supermercado; compra do mês',
        type: 'EXPENSE',
        amount: 125.5,
        source: 'MANUAL',
        bank: null,
        category: { name: 'Alimentação' },
      },
      {
        date: new Date('2026-06-10T12:00:00Z'),
        description: 'Pagamento "urgente"',
        type: 'INCOME',
        amount: 1000,
        source: 'IMPORT',
        bank: 'nubank',
        category: { name: 'Outros' },
      },
    ] as any)

    const csv = await reportService.exportTransactions('user-1', 6, 2026)

    expect(csv.charCodeAt(0)).toBe(0xfeff)
    const lines = csv.slice(1).split('\r\n')
    expect(lines[0]).toBe('Data;Descrição;Categoria;Tipo;Valor;Origem')
    expect(lines[1]).toBe('05/06/2026;"Supermercado; compra do mês";Alimentação;Despesa;125,50;Manual')
    expect(lines[2]).toBe('10/06/2026;"Pagamento ""urgente""";Outros;Receita;1000,00;Importação (Nubank)')

    expect(prismaMock.transaction.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where:   expect.objectContaining({ userId: 'user-1', deletedAt: null }),
      orderBy: { date: 'asc' },
    }))
  })

  it('returns only the header (with BOM) when there are no transactions in the period', async () => {
    prismaMock.transaction.findMany.mockResolvedValue([] as any)

    const csv = await reportService.exportTransactions('user-1', 6, 2026)

    expect(csv).toBe('﻿Data;Descrição;Categoria;Tipo;Valor;Origem')
  })
})
