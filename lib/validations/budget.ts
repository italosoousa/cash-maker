import { z } from 'zod'

export const budgetUpsertSchema = z.object({
  categoryId: z.string().min(1, 'Categoria é obrigatória'),
  amount: z.coerce.number()
    .positive('Valor deve ser positivo')
    .max(999999.99, 'Valor máximo é R$ 999.999,99'),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000),
})

export const budgetQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000),
})

export const budgetReplicateSchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000),
})
