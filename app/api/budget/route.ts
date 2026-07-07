import { budgetQuerySchema, budgetUpsertSchema } from '@/lib/validations/budget'
import { budgetService } from '@/services/budget.service'
import { currentMonthYearBRT } from '@/lib/utils'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'
import { BadRequest } from '@/lib/errors'

export const GET = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const { searchParams } = new URL(request.url)
  const current = currentMonthYearBRT()

  const parsed = budgetQuerySchema.safeParse({
    month: searchParams.get('month') ?? String(current.month),
    year:  searchParams.get('year')  ?? String(current.year),
  })
  if (!parsed.success) throw BadRequest(parsed.error.errors[0]?.message ?? 'Parâmetros inválidos')

  return ok(await budgetService.getOverview(userId, parsed.data.month, parsed.data.year))
})

export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const data = await parseBody(request, budgetUpsertSchema)
  return ok(await budgetService.upsert(userId, data))
})
