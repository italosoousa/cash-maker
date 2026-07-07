import { budgetRepository } from '@/repositories/budget.repository'
import { categoryRepository } from '@/repositories/category.repository'
import { getPreviousMonthYear } from '@/lib/utils'
import { NotFound } from '@/lib/errors'
import type { BudgetAlert, BudgetOverviewResponse, BudgetReplicateResult, BudgetStatus, BudgetUpsertInput } from '@/types'

function budgetStatus(percentage: number): BudgetStatus {
  if (percentage >= 100) return 'exceeded'
  if (percentage >= 80) return 'warning'
  return 'ok'
}

export const budgetService = {
  async getOverview(userId: string, month: number, year: number): Promise<BudgetOverviewResponse> {
    const [budgets, spentRows] = await Promise.all([
      budgetRepository.findByPeriod(userId, month, year),
      budgetRepository.getSpentByCategory(userId, month, year),
    ])

    const spentMap = new Map(spentRows.map(r => [r.categoryId, r.spent]))

    const budgeted = budgets.map(b => {
      const amount = Number(b.amount)
      const spent = spentMap.get(b.categoryId) ?? 0
      const percentage = amount > 0 ? Math.round((spent / amount) * 100) : 0

      return {
        budgetId: b.id,
        categoryId: b.categoryId,
        categoryName: b.category.name,
        categoryIcon: b.category.icon,
        categoryColor: b.category.color,
        amount,
        spent,
        percentage,
        remaining: amount - spent,
        status: budgetStatus(percentage),
      }
    })

    const budgetedCategoryIds = new Set(budgets.map(b => b.categoryId))

    const noBudget = spentRows
      .filter(r => !budgetedCategoryIds.has(r.categoryId) && r.spent > 0)
      .map(r => ({
        categoryId: r.categoryId,
        categoryName: r.categoryName,
        categoryIcon: r.categoryIcon,
        categoryColor: r.categoryColor,
        spent: r.spent,
      }))

    return {
      month,
      year,
      budgeted,
      noBudget,
      summary: {
        totalBudgeted: budgeted.reduce((sum, b) => sum + b.amount, 0),
        totalSpent: spentRows.reduce((sum, r) => sum + r.spent, 0),
      },
    }
  },

  async getCategoryProgress(userId: string, categoryId: string, month: number, year: number): Promise<BudgetAlert | null> {
    const [budgets, spentRows] = await Promise.all([
      budgetRepository.findByPeriod(userId, month, year),
      budgetRepository.getSpentByCategory(userId, month, year),
    ])

    const budget = budgets.find(b => b.categoryId === categoryId)
    if (!budget) return null

    const amount = Number(budget.amount)
    const spent = spentRows.find(r => r.categoryId === categoryId)?.spent ?? 0
    const percentage = amount > 0 ? Math.round((spent / amount) * 100) : 0

    if (percentage < 80) return null

    return {
      categoryId,
      categoryName: budget.category.name,
      amount,
      spent,
      percentage,
      status: percentage >= 100 ? 'exceeded' : 'warning',
    }
  },

  async upsert(userId: string, data: BudgetUpsertInput) {
    const category = await categoryRepository.findById(data.categoryId, userId)
    if (!category) throw NotFound('Categoria não encontrada')

    const budget = await budgetRepository.upsert(userId, data.categoryId, data.amount, data.month, data.year)

    return {
      budgetId: budget.id,
      categoryId: budget.categoryId,
      amount: Number(budget.amount),
      month: budget.month,
      year: budget.year,
    }
  },

  async replicatePrevious(userId: string, month: number, year: number): Promise<BudgetReplicateResult> {
    const { month: prevMonth, year: prevYear } = getPreviousMonthYear(month, year)

    const prevBudgets = await budgetRepository.findByPeriod(userId, prevMonth, prevYear)
    if (prevBudgets.length === 0) return { replicated: 0 }

    const destBudgets = await budgetRepository.findByPeriod(userId, month, year)
    const destCategoryIds = new Set(destBudgets.map(b => b.categoryId))

    const toCreate = prevBudgets
      .filter(b => !destCategoryIds.has(b.categoryId))
      .map(b => ({ userId, categoryId: b.categoryId, amount: Number(b.amount), month, year }))

    if (toCreate.length === 0) return { replicated: 0 }

    await budgetRepository.createMany(toCreate)
    return { replicated: toCreate.length }
  },

  async delete(userId: string, id: string) {
    const budget = await budgetRepository.findById(id, userId)
    if (!budget) throw NotFound('Orçamento não encontrado')

    await budgetRepository.delete(id, userId)
    return { id }
  },
}
