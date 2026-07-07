import { z } from 'zod'
import { profileService } from '@/services/profile.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Senha atual obrigatória'),
  newPassword:     z.string().min(8, 'Nova senha deve ter ao menos 8 caracteres'),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, {
  message: 'As senhas não coincidem',
  path:    ['confirmPassword'],
})

// PATCH /api/profile/password
export const PATCH = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const { currentPassword, newPassword } = await parseBody(request, changePasswordSchema)
  return ok(await profileService.changePassword(userId, currentPassword, newPassword))
})
