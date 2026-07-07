import { netWorthSnapshotService } from '@/services/net-worth-snapshot.service'
import { handleRoute, requireUserId, ok } from '@/lib/api'

export const GET = handleRoute(async () => {
  const userId = await requireUserId()
  return ok(await netWorthSnapshotService.listHistory(userId))
})
