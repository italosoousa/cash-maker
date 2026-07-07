import { z } from 'zod'
import { profileService } from '@/services/profile.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

const updateNameSchema = z.object({
  name: z.string().min(2, 'Nome muito curto').max(80, 'Nome muito longo').trim(),
})

// GET /api/profile — dados do usuário + estatísticas
export const GET = handleRoute(async () => {
  const userId = await requireUserId()
  return ok(await profileService.getProfile(userId))
})

// PATCH /api/profile — atualiza nome
export const PATCH = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const { name } = await parseBody(request, updateNameSchema)
  return ok(await profileService.updateName(userId, name))
})
