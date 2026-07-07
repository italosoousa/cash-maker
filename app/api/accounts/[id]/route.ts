import { accountUpdateSchema } from '@/lib/validations/account'
import { accountService } from '@/services/account.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

type Params = { params: Promise<{ id: string }> }

export const PATCH = handleRoute(async (request: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  const data = await parseBody(request, accountUpdateSchema)
  return ok(await accountService.update(userId, id, data))
})

export const DELETE = handleRoute(async (_: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  const account = await accountService.delete(userId, id)
  return ok({ id: account.id })
})
