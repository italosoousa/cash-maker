import { accountSchema } from '@/lib/validations/account'
import { accountService } from '@/services/account.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

export const GET = handleRoute(async () => {
  const userId = await requireUserId()
  const [{ accounts }, netWorth] = await Promise.all([
    accountService.list(userId),
    accountService.getNetWorth(userId),
  ])
  return ok({ accounts, netWorth })
})

export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const data = await parseBody(request, accountSchema)
  return ok(await accountService.create(userId, data), 201)
})
