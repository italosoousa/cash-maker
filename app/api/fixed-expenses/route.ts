import { fixedExpenseSchema } from '@/lib/validations/fixed-expense'
import { fixedExpenseService } from '@/services/fixed-expense.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

export const GET = handleRoute(async () => {
  const userId = await requireUserId()
  return ok(await fixedExpenseService.getAll(userId))
})

export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const data = await parseBody(request, fixedExpenseSchema)
  return ok(await fixedExpenseService.create(userId, data), 201)
})
