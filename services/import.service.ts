import { parseNubankCredit } from '@/lib/importar/parsers/nubank-credit'
import { parseNubankAccount } from '@/lib/importar/parsers/nubank-account'
import type { ImportType, PreviewResult } from '@/lib/importar/types'
import { importRepository, type ImportTransactionData } from '@/repositories/import.repository'
import { Unprocessable, BadRequest } from '@/lib/errors'

export const importService = {
  /**
   * Faz o parse do CSV, resolve as categorias do usuário e monta o preview.
   * Não persiste nada — apenas prepara os dados para revisão.
   */
  async preview(
    userId: string,
    { bank, importType, csvText }: { bank: string; importType: ImportType; csvText: string },
  ): Promise<PreviewResult> {
    // Seleciona o parser conforme banco/tipo (fora do try p/ não mascarar).
    const parser =
      bank === 'nubank' && importType === 'fatura'  ? parseNubankCredit  :
      bank === 'nubank' && importType === 'extrato' ? parseNubankAccount :
      null
    if (!parser) throw Unprocessable(`Parser para "${bank} / ${importType}" ainda não disponível.`)

    let rows
    try {
      rows = parser(csvText)
    } catch (err) {
      throw Unprocessable(err instanceof Error ? err.message : 'Erro ao processar arquivo')
    }

    // Resolve categoryId a partir do nome detectado.
    const userCategories = await importRepository.findUserCategories(userId)
    const catMap = new Map(userCategories.map(c => [c.name.toLowerCase(), c.id]))
    const outrosId = catMap.get('outros') ?? null

    for (const row of rows) {
      if (row.rowType === 'EXPENSE') {
        row.categoryId = row.categoryName
          ? catMap.get(row.categoryName.toLowerCase()) ?? outrosId
          : null // precisará de revisão manual
      } else if (row.rowType === 'INCOME') {
        // Receitas: pré-atribui "Outros" — o usuário pode trocar na revisão.
        row.categoryId = outrosId
      }
    }

    const expenseRows = rows.filter(r => r.rowType === 'EXPENSE')
    const incomeRows  = rows.filter(r => r.rowType === 'INCOME')
    const paymentRow  = rows.find(r => r.rowType === 'PAYMENT')
    const investRows  = rows.filter(r => r.rowType === 'INVESTMENT')

    return {
      bank,
      importType,
      rows,
      totalExpense:       expenseRows.reduce((s, r) => s + r.amount, 0),
      totalIncome:        incomeRows.reduce((s, r) => s + r.amount, 0),
      paymentAmount:      paymentRow?.amount ?? null,
      investmentCount:    investRows.length,
      uncategorizedCount: expenseRows.filter(r => !r.categoryId).length,
    }
  },

  /**
   * Persiste as transações confirmadas após revisão.
   * Valida que todas as categorias pertencem ao usuário (RN03).
   */
  async confirm(
    userId: string,
    { rows, importFrom, bank }: { rows: ImportTransactionData[]; importFrom?: string | null; bank?: string | null },
  ): Promise<{ imported: number }> {
    const categoryIds = [...new Set(rows.map(r => r.categoryId))]
    const owned = await importRepository.findOwnedCategoryIds(userId, categoryIds)
    const validIds = new Set(owned.map(c => c.id))

    if (categoryIds.some(id => !validIds.has(id))) throw BadRequest('Categoria inválida detectada')

    const created = await importRepository.createMany(userId, rows, importFrom ?? null, bank ?? null)
    return { imported: created.length }
  },
}
