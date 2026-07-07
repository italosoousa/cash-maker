import { z } from 'zod'
import { savingPlanService } from '@/services/saving-plan.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

type Params = { params: Promise<{ id: string }> }

const updateSchema = z.object({
  name:          z.string().min(1).max(80).optional(),
  icon:          z.string().min(1).optional(),
  color:         z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  targetAmount:  z.number().positive().optional(),
  currentAmount: z.number().min(0).optional(),
  dueDate:       z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  notes:         z.string().max(500).nullable().optional(),
})

export const PATCH = handleRoute(async (request: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  const data = await parseBody(request, updateSchema)
  return ok(await savingPlanService.update(userId, id, data))
})

export const DELETE = handleRoute(async (_: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  await savingPlanService.delete(userId, id)
  return ok({ ok: true })
})
