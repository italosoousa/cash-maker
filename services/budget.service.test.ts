import { mockDeep, mockReset, type DeepMockProxy } from 'jest-mock-extended'
import type { PrismaClient } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { budgetService } from '@/services/budget.service'

jest.mock('@/lib/prisma', () => ({
  prisma: mockDeep<PrismaClient>(),
}))

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>

beforeEach(() => {
  mockReset(prismaMock)
})

describe('budgetService.getOverview', () => {
  it('returns budgeted items with spent, percentage, remaining and status correctly computed', async () => {
    prismaMock.budget.findMany.mockResolvedValue([
      {
        id: 'bgt_1', amount: 500, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_1',
        createdAt: new Date(), updatedAt: new Date(),
        category: { id: 'cat_1', name: 'Alimentação', icon: 'Utensils', color: '#7C8CF8' },
      },
      {
        id: 'bgt_2', amount: 300, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_2',
        createdAt: new Date(), updatedAt: new Date(),
        category: { id: 'cat_2', name: 'Transporte', icon: 'Car', color: '#52B788' },
      },
      {
        id: 'bgt_3', amount: 400, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_4',
        createdAt: new Date(), updatedAt: new Date(),
        category: { id: 'cat_4', name: 'Saúde', icon: 'Heart', color: '#E07A5F' },
      },
    ] as any)

    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([
      { categoryId: 'cat_1', _sum: { amount: 410 } },
      { categoryId: 'cat_2', _sum: { amount: 320 } },
      { categoryId: 'cat_4', _sum: { amount: 0 } },
    ])

    prismaMock.category.findMany.mockResolvedValue([] as any)

    const result = await budgetService.getOverview('user-1', 6, 2026)

    expect(result.budgeted).toEqual([
      {
        budgetId: 'bgt_1', categoryId: 'cat_1', categoryName: 'Alimentação',
        categoryIcon: 'Utensils', categoryColor: '#7C8CF8',
        amount: 500, spent: 410, percentage: 82, remaining: 90, status: 'warning',
      },
      {
        budgetId: 'bgt_2', categoryId: 'cat_2', categoryName: 'Transporte',
        categoryIcon: 'Car', categoryColor: '#52B788',
        amount: 300, spent: 320, percentage: 107, remaining: -20, status: 'exceeded',
      },
      {
        budgetId: 'bgt_3', categoryId: 'cat_4', categoryName: 'Saúde',
        categoryIcon: 'Heart', categoryColor: '#E07A5F',
        amount: 400, spent: 0, percentage: 0, remaining: 400, status: 'ok',
      },
    ])

    expect(prismaMock.budget.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'user-1', month: 6, year: 2026 },
    }))
    expect(prismaMock.transaction.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ userId: 'user-1', deletedAt: null, type: 'EXPENSE' }),
    }))
  })

  it('lists categories with spending but no budget under noBudget, with category details', async () => {
    prismaMock.budget.findMany.mockResolvedValue([] as any)

    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([
      { categoryId: 'cat_3', _sum: { amount: 120 } },
    ])

    prismaMock.category.findMany.mockResolvedValue([
      { id: 'cat_3', name: 'Lazer', icon: 'Gamepad2', color: '#F2CC8F' },
    ] as any)

    const result = await budgetService.getOverview('user-1', 6, 2026)

    expect(result.noBudget).toEqual([
      { categoryId: 'cat_3', categoryName: 'Lazer', categoryIcon: 'Gamepad2', categoryColor: '#F2CC8F', spent: 120 },
    ])
    expect(result.budgeted).toEqual([])
  })

  it('computes summary.totalBudgeted and summary.totalSpent across budgeted and noBudget categories', async () => {
    prismaMock.budget.findMany.mockResolvedValue([
      {
        id: 'bgt_1', amount: 500, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_1',
        createdAt: new Date(), updatedAt: new Date(),
        category: { id: 'cat_1', name: 'Alimentação', icon: 'Utensils', color: '#7C8CF8' },
      },
    ] as any)

    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([
      { categoryId: 'cat_1', _sum: { amount: 410 } },
      { categoryId: 'cat_3', _sum: { amount: 120 } },
    ])

    prismaMock.category.findMany.mockResolvedValue([
      { id: 'cat_3', name: 'Lazer', icon: 'Gamepad2', color: '#F2CC8F' },
    ] as any)

    const result = await budgetService.getOverview('user-1', 6, 2026)

    expect(result.summary).toEqual({ totalBudgeted: 500, totalSpent: 530 })
  })

  it('returns empty budgeted/noBudget and zeroed summary when there are no budgets nor transactions', async () => {
    prismaMock.budget.findMany.mockResolvedValue([] as any)
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([])
    prismaMock.category.findMany.mockResolvedValue([] as any)

    const result = await budgetService.getOverview('user-1', 6, 2026)

    expect(result).toEqual({
      month: 6, year: 2026,
      budgeted: [], noBudget: [],
      summary: { totalBudgeted: 0, totalSpent: 0 },
    })
  })

  it('excludes soft-deleted transactions from spent (RN02) via groupBy where deletedAt: null', async () => {
    prismaMock.budget.findMany.mockResolvedValue([
      {
        id: 'bgt_1', amount: 500, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_1',
        createdAt: new Date(), updatedAt: new Date(),
        category: { id: 'cat_1', name: 'Alimentação', icon: 'Utensils', color: '#7C8CF8' },
      },
    ] as any)
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([
      { categoryId: 'cat_1', _sum: { amount: 100 } },
    ])
    prismaMock.category.findMany.mockResolvedValue([] as any)

    await budgetService.getOverview('user-1', 6, 2026)

    expect(prismaMock.transaction.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ deletedAt: null }),
    }))
  })

  it('filters budgets and transactions by userId (RN01/RN03)', async () => {
    prismaMock.budget.findMany.mockResolvedValue([] as any)
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([])
    prismaMock.category.findMany.mockResolvedValue([] as any)

    await budgetService.getOverview('user-2', 6, 2026)

    expect(prismaMock.budget.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ userId: 'user-2' }),
    }))
    expect(prismaMock.transaction.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ userId: 'user-2' }),
    }))
  })
})

describe('budgetService.getCategoryProgress', () => {
  it('returns null when there is no budget defined for the category/month', async () => {
    prismaMock.budget.findMany.mockResolvedValue([] as any)
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([
      { categoryId: 'cat_1', _sum: { amount: 600 } },
    ])
    prismaMock.category.findMany.mockResolvedValue([] as any)

    const result = await budgetService.getCategoryProgress('user-1', 'cat_1', 6, 2026)

    expect(result).toBeNull()
  })

  it('returns null when percentage is below 80', async () => {
    prismaMock.budget.findMany.mockResolvedValue([
      {
        id: 'bgt_1', amount: 500, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_1',
        createdAt: new Date(), updatedAt: new Date(),
        category: { id: 'cat_1', name: 'Alimentação', icon: 'utensils', color: '#7C8CF8' },
      },
    ] as any)
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([
      { categoryId: 'cat_1', _sum: { amount: 350 } },
    ])
    prismaMock.category.findMany.mockResolvedValue([] as any)

    const result = await budgetService.getCategoryProgress('user-1', 'cat_1', 6, 2026)

    expect(result).toBeNull()
  })

  it('returns status "warning" when percentage is between 80 and 99', async () => {
    prismaMock.budget.findMany.mockResolvedValue([
      {
        id: 'bgt_1', amount: 500, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_1',
        createdAt: new Date(), updatedAt: new Date(),
        category: { id: 'cat_1', name: 'Alimentação', icon: 'utensils', color: '#7C8CF8' },
      },
    ] as any)
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([
      { categoryId: 'cat_1', _sum: { amount: 410 } },
    ])
    prismaMock.category.findMany.mockResolvedValue([] as any)

    const result = await budgetService.getCategoryProgress('user-1', 'cat_1', 6, 2026)

    expect(result).toEqual({
      categoryId: 'cat_1', categoryName: 'Alimentação',
      amount: 500, spent: 410, percentage: 82, status: 'warning',
    })
  })

  it('returns status "exceeded" when percentage is 100 or above', async () => {
    prismaMock.budget.findMany.mockResolvedValue([
      {
        id: 'bgt_2', amount: 300, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_2',
        createdAt: new Date(), updatedAt: new Date(),
        category: { id: 'cat_2', name: 'Transporte', icon: 'car', color: '#52B788' },
      },
    ] as any)
    ;(prismaMock.transaction.groupBy as any).mockResolvedValue([
      { categoryId: 'cat_2', _sum: { amount: 320 } },
    ])
    prismaMock.category.findMany.mockResolvedValue([] as any)

    const result = await budgetService.getCategoryProgress('user-1', 'cat_2', 6, 2026)

    expect(result).toEqual({
      categoryId: 'cat_2', categoryName: 'Transporte',
      amount: 300, spent: 320, percentage: 107, status: 'exceeded',
    })
  })
})

describe('budgetService.upsert', () => {
  it('creates/updates a budget when categoryId belongs to the user', async () => {
    prismaMock.category.findFirst.mockResolvedValue({ id: 'cat_1', userId: 'user-1' } as any)
    prismaMock.budget.upsert.mockResolvedValue({
      id: 'bgt_1', amount: 500, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_1',
      createdAt: new Date(), updatedAt: new Date(),
    } as any)

    const result = await budgetService.upsert('user-1', { categoryId: 'cat_1', amount: 500, month: 6, year: 2026 })

    expect(result).toEqual({ budgetId: 'bgt_1', categoryId: 'cat_1', amount: 500, month: 6, year: 2026 })
    expect(prismaMock.budget.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId_categoryId_month_year: { userId: 'user-1', categoryId: 'cat_1', month: 6, year: 2026 } },
    }))
  })

  it('throws "Categoria não encontrada" when categoryId does not belong to the user (RN03)', async () => {
    prismaMock.category.findFirst.mockResolvedValue(null)

    await expect(
      budgetService.upsert('user-1', { categoryId: 'cat_999', amount: 500, month: 6, year: 2026 })
    ).rejects.toThrow('Categoria não encontrada')

    expect(prismaMock.budget.upsert).not.toHaveBeenCalled()
  })
})

describe('budgetService.replicatePrevious', () => {
  it('creates budgets only for previous-month categories without a budget in the destination month', async () => {
    prismaMock.budget.findMany
      .mockResolvedValueOnce([
        {
          id: 'bgt_prev_1', amount: 500, month: 5, year: 2026, userId: 'user-1', categoryId: 'cat_1',
          createdAt: new Date(), updatedAt: new Date(),
          category: { id: 'cat_1', name: 'Alimentação', icon: 'utensils', color: '#7C8CF8' },
        },
        {
          id: 'bgt_prev_2', amount: 300, month: 5, year: 2026, userId: 'user-1', categoryId: 'cat_2',
          createdAt: new Date(), updatedAt: new Date(),
          category: { id: 'cat_2', name: 'Transporte', icon: 'car', color: '#52B788' },
        },
      ] as any)
      .mockResolvedValueOnce([
        {
          id: 'bgt_dest_2', amount: 999, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_2',
          createdAt: new Date(), updatedAt: new Date(),
          category: { id: 'cat_2', name: 'Transporte', icon: 'car', color: '#52B788' },
        },
      ] as any)
    prismaMock.budget.createMany.mockResolvedValue({ count: 1 } as any)

    const result = await budgetService.replicatePrevious('user-1', 6, 2026)

    expect(result).toEqual({ replicated: 1 })
    expect(prismaMock.budget.createMany).toHaveBeenCalledWith(expect.objectContaining({
      data: [{ userId: 'user-1', categoryId: 'cat_1', amount: 500, month: 6, year: 2026 }],
    }))
  })

  it('does not overwrite budgets that already exist in the destination month', async () => {
    prismaMock.budget.findMany
      .mockResolvedValueOnce([
        {
          id: 'bgt_prev_1', amount: 500, month: 5, year: 2026, userId: 'user-1', categoryId: 'cat_1',
          createdAt: new Date(), updatedAt: new Date(),
          category: { id: 'cat_1', name: 'Alimentação', icon: 'utensils', color: '#7C8CF8' },
        },
      ] as any)
      .mockResolvedValueOnce([
        {
          id: 'bgt_dest_1', amount: 999, month: 6, year: 2026, userId: 'user-1', categoryId: 'cat_1',
          createdAt: new Date(), updatedAt: new Date(),
          category: { id: 'cat_1', name: 'Alimentação', icon: 'utensils', color: '#7C8CF8' },
        },
      ] as any)

    const result = await budgetService.replicatePrevious('user-1', 6, 2026)

    expect(result).toEqual({ replicated: 0 })
    expect(prismaMock.budget.createMany).not.toHaveBeenCalled()
  })

  it('returns { replicated: 0 } without changes when the previous month has no budgets', async () => {
    prismaMock.budget.findMany.mockResolvedValueOnce([] as any)

    const result = await budgetService.replicatePrevious('user-1', 6, 2026)

    expect(result).toEqual({ replicated: 0 })
    expect(prismaMock.budget.findMany).toHaveBeenCalledTimes(1)
    expect(prismaMock.budget.createMany).not.toHaveBeenCalled()
  })

  it('returns { replicated: N } with the number of budgets actually created', async () => {
    prismaMock.budget.findMany
      .mockResolvedValueOnce([
        {
          id: 'bgt_prev_1', amount: 500, month: 5, year: 2026, userId: 'user-1', categoryId: 'cat_1',
          createdAt: new Date(), updatedAt: new Date(),
          category: { id: 'cat_1', name: 'Alimentação', icon: 'utensils', color: '#7C8CF8' },
        },
        {
          id: 'bgt_prev_2', amount: 300, month: 5, year: 2026, userId: 'user-1', categoryId: 'cat_2',
          createdAt: new Date(), updatedAt: new Date(),
          category: { id: 'cat_2', name: 'Transporte', icon: 'car', color: '#52B788' },
        },
      ] as any)
      .mockResolvedValueOnce([] as any)
    prismaMock.budget.createMany.mockResolvedValue({ count: 2 } as any)

    const result = await budgetService.replicatePrevious('user-1', 6, 2026)

    expect(result).toEqual({ replicated: 2 })
    expect(prismaMock.budget.createMany).toHaveBeenCalledWith(expect.objectContaining({
      data: [
        { userId: 'user-1', categoryId: 'cat_1', amount: 500, month: 6, year: 2026 },
        { userId: 'user-1', categoryId: 'cat_2', amount: 300, month: 6, year: 2026 },
      ],
    }))
  })
})

describe('budgetService.delete', () => {
  it('deletes a budget that belongs to the user', async () => {
    prismaMock.budget.findFirst.mockResolvedValue({ id: 'bgt_1', userId: 'user-1' } as any)
    prismaMock.budget.delete.mockResolvedValue({ id: 'bgt_1' } as any)

    await budgetService.delete('user-1', 'bgt_1')

    expect(prismaMock.budget.delete).toHaveBeenCalledWith({ where: { id: 'bgt_1', userId: 'user-1' } })
  })

  it('throws "Orçamento não encontrado" when the budget does not belong to the user (RN03)', async () => {
    prismaMock.budget.findFirst.mockResolvedValue(null)

    await expect(budgetService.delete('user-1', 'bgt_999')).rejects.toThrow('Orçamento não encontrado')
    expect(prismaMock.budget.delete).not.toHaveBeenCalled()
  })
})
