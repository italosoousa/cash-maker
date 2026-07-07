import { budgetService } from '@/services/budget.service'
import { handleRoute, requireUserId, ok } from '@/lib/api'

type Params = { params: Promise<{ id: string }> }

export const DELETE = handleRoute(async (_: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  return ok(await budgetService.delete(userId, id))
})
