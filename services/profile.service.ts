import bcrypt from 'bcryptjs'
import { profileRepository } from '@/repositories/profile.repository'
import { NotFound, BadRequest } from '@/lib/errors'

export const profileService = {
  async getProfile(userId: string) {
    const user = await profileRepository.findWithStats(userId)
    if (!user) throw NotFound('Usuário não encontrado')
    return user
  },

  async updateName(userId: string, name: string) {
    return profileRepository.updateName(userId, name)
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await profileRepository.findPasswordHash(userId)
    if (!user) throw NotFound('Usuário não encontrado')

    // password pode ser null para contas criadas via OAuth (Google) — nesse caso é inválido.
    const valid = await bcrypt.compare(currentPassword, user.password ?? '')
    if (!valid) throw BadRequest('Senha atual incorreta')

    const hash = await bcrypt.hash(newPassword, 12)
    await profileRepository.updatePassword(userId, hash)
    return { success: true }
  },
}
