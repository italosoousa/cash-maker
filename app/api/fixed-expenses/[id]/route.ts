import { updateFixedExpenseSchema } from '@/lib/validations/fixed-expense'
import { fixedExpenseService } from '@/services/fixed-expense.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

type Params = { params: Promise<{ id: string }> }

export const PATCH = handleRoute(async (request: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  const data = await parseBody(request, updateFixedExpenseSchema)
  return ok(await fixedExpenseService.update(userId, id, data))
})

export const DELETE = handleRoute(async (_: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  await fixedExpenseService.delete(userId, id)
  return ok({ success: true })
})
