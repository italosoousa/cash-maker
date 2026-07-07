import { savingPlanSnapshotService } from '@/services/saving-plan-snapshot.service'
import { handleRoute, requireUserId, ok } from '@/lib/api'

type Params = { params: Promise<{ id: string }> }

export const GET = handleRoute(async (_: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  return ok(await savingPlanSnapshotService.listHistory(userId, id))
})
