import { categorySchema } from '@/lib/validations/category'
import { categoryService } from '@/services/category.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

export const GET = handleRoute(async () => {
  const userId = await requireUserId()
  return ok(await categoryService.getAll(userId))
})

export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const data = await parseBody(request, categorySchema)
  return ok(await categoryService.create(userId, data), 201)
})
