import { z } from 'zod'
import { savingPlanService } from '@/services/saving-plan.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

const createSchema = z.object({
  name:          z.string().min(1).max(80),
  icon:          z.string().min(1),
  color:         z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  targetAmount:  z.number().positive(),
  currentAmount: z.number().min(0).default(0),
  dueDate:       z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  notes:         z.string().max(500).nullable().optional(),
})

export const GET = handleRoute(async () => {
  const userId = await requireUserId()
  const [plans, summary] = await Promise.all([
    savingPlanService.list(userId),
    savingPlanService.getSummary(userId),
  ])
  return ok({ plans, summary })
})

export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const data = await parseBody(request, createSchema)
  return ok(await savingPlanService.create(userId, data), 201)
})
