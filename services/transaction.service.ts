import { transactionRepository } from '@/repositories/transaction.repository'
import { categoryRepository }    from '@/repositories/category.repository'
import { budgetService }         from '@/services/budget.service'
import { accountService }        from '@/services/account.service'
import { currentMonthYearBRT }   from '@/lib/utils'
import { NotFound }              from '@/lib/errors'
import type { TransactionInput, TransactionFilters } from '@/lib/validations/transaction'
import type { BudgetAlert } from '@/types'

async function getBudgetAlert(userId: string, transaction: { type: string; date: Date; categoryId: string | null }): Promise<BudgetAlert | null> {
  if (transaction.type !== 'EXPENSE' || !transaction.categoryId) return null
  const { month, year } = currentMonthYearBRT(new Date(transaction.date))
  return budgetService.getCategoryProgress(userId, transaction.categoryId, month, year)
}

export const transactionService = {
  async getAll(userId: string, filters: TransactionFilters) {
    return transactionRepository.findAllByUser(userId, filters)
  },

  async create(userId: string, data: TransactionInput) {
    if (data.type === 'TRANSFER') {
      await accountService.assertAccountsBelongToUser(userId, [data.accountId, data.toAccountId])
      const transaction = await transactionRepository.create({ ...data, categoryId: null, userId })
      const budgetAlert = await getBudgetAlert(userId, transaction)
      return { transaction, budgetAlert }
    }

    // RN04 — se categoryId não informado, busca "Outros"
    let { categoryId } = data
    if (!categoryId) {
      const categories = await categoryRepository.findAllByUser(userId)
      const outros = categories.find(c => c.name === 'Outros')
      if (outros) categoryId = outros.id
    }
    const transaction = await transactionRepository.create({ ...data, categoryId, userId })
    const budgetAlert = await getBudgetAlert(userId, transaction)
    return { transaction, budgetAlert }
  },

  async update(userId: string, id: string, data: Partial<TransactionInput>) {
    const tx = await transactionRepository.findById(id, userId)
    if (!tx) throw NotFound('Transação não encontrada')

    if (data.type === 'TRANSFER') {
      await accountService.assertAccountsBelongToUser(userId, [data.accountId, data.toAccountId])
      const transaction = await transactionRepository.update(id, userId, { ...data, categoryId: null })
      const budgetAlert = await getBudgetAlert(userId, transaction)
      return { transaction, budgetAlert }
    }

    const transaction = await transactionRepository.update(id, userId, data)
    const budgetAlert = await getBudgetAlert(userId, transaction)
    return { transaction, budgetAlert }
  },

  async delete(userId: string, id: string) {
    const tx = await transactionRepository.findById(id, userId)
    if (!tx) throw NotFound('Transação não encontrada')
    return transactionRepository.softDelete(id, userId)  // RN02 — soft delete
  },

  async getBalance(userId: string) {
    return transactionRepository.getBalance(userId)
  },
}
