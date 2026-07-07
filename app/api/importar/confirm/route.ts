import { z } from 'zod'
import { importService } from '@/services/import.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

const rowSchema = z.object({
  date:        z.string(),
  description: z.string(),
  amount:      z.number().positive(),
  categoryId:  z.string(),
  type:        z.enum(['EXPENSE', 'INCOME']).default('EXPENSE'),
})

const confirmSchema = z.object({
  rows:       z.array(rowSchema).min(1),
  importFrom: z.enum(['fatura', 'extrato']).optional(),
  bank:       z.string().optional(), // 'nubank' | 'bb' | etc.
})

/**
 * POST /api/importar/confirm
 * Cria as transações confirmadas pelo usuário após revisão.
 */
export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const { rows, importFrom, bank } = await parseBody(request, confirmSchema)
  return ok(await importService.confirm(userId, { rows, importFrom, bank }), 201)
})
