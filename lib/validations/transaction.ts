import { z } from 'zod'

const transactionBaseSchema = z.object({
  type:        z.enum(['INCOME', 'EXPENSE', 'TRANSFER']),
  amount:      z.number({ invalid_type_error: 'Valor inválido' }).positive('Valor deve ser positivo'),
  description: z.string().min(1, 'Descrição obrigatória').max(200),
  date:        z.string().min(1, 'Data obrigatória'),
  categoryId:  z.string().optional(),
  accountId:   z.string().optional(),
  toAccountId: z.string().optional(),
  notes:       z.string().max(500).optional(),
})

type TransactionRefineShape = {
  type?: 'INCOME' | 'EXPENSE' | 'TRANSFER'
  categoryId?: string
  accountId?: string
  toAccountId?: string
}

function refineTransferFields(data: TransactionRefineShape, ctx: z.RefinementCtx) {
  if (!data.type) return

  if (data.type === 'TRANSFER') {
    if (data.categoryId) {
      ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'Transferências não possuem categoria' })
    }
    if (!data.accountId || !data.toAccountId) {
      ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Selecione a conta de origem e a conta de destino' })
    } else if (data.accountId === data.toAccountId) {
      ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Conta de origem e destino devem ser diferentes' })
    }
  } else {
    if (!data.categoryId) {
      ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'Categoria obrigatória' })
    }
    if (data.toAccountId) {
      ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Conta de destino não é permitida para receitas/despesas' })
    }
  }
}

export const transactionSchema = transactionBaseSchema.superRefine(refineTransferFields)

export const updateTransactionSchema = transactionBaseSchema.partial().superRefine(refineTransferFields)

export const transactionFiltersSchema = z.object({
  type:       z.enum(['INCOME', 'EXPENSE', 'TRANSFER', 'ALL']).optional(),
  categoryId: z.string().optional(),
  accountId:  z.string().optional(),
  source:     z.enum(['MANUAL', 'AUTO', 'IMPORT']).optional(),
  search:     z.string().optional(),
  startDate:  z.string().optional(),
  endDate:    z.string().optional(),
  page:       z.coerce.number().int().positive().default(1),
  limit:      z.coerce.number().int().positive().max(100).default(20),
})

export type TransactionInput   = z.infer<typeof transactionSchema>
export type TransactionFilters = z.infer<typeof transactionFiltersSchema>
