import { updateCategorySchema } from '@/lib/validations/category'
import { categoryService } from '@/services/category.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

type Params = { params: Promise<{ id: string }> }

export const PATCH = handleRoute(async (request: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  const data = await parseBody(request, updateCategorySchema)
  return ok(await categoryService.update(userId, id, data))
})

export const DELETE = handleRoute(async (_: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  await categoryService.delete(userId, id)
  return ok({ success: true })
})
