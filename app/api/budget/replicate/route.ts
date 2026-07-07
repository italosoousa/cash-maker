import { budgetReplicateSchema } from '@/lib/validations/budget'
import { budgetService } from '@/services/budget.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const data = await parseBody(request, budgetReplicateSchema)
  return ok(await budgetService.replicatePrevious(userId, data.month, data.year))
})
