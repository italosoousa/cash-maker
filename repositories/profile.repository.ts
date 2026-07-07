import { prisma } from '@/lib/prisma'

export const profileRepository = {
  /** Dados do usuário + estatísticas de uso (transações ativas, categorias, gastos fixos ativos). */
  findWithStats(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id:        true,
        name:      true,
        email:     true,
        createdAt: true,
        _count: {
          select: {
            transactions:  { where: { deletedAt: null } },
            categories:    true,
            fixedExpenses: { where: { isActive: true } },
          },
        },
      },
    })
  },

  updateName(userId: string, name: string) {
    return prisma.user.update({
      where:  { id: userId },
      data:   { name },
      select: { id: true, name: true, email: true },
    })
  },

  findPasswordHash(userId: string) {
    return prisma.user.findUnique({
      where:  { id: userId },
      select: { password: true },
    })
  },

  updatePassword(userId: string, passwordHash: string) {
    return prisma.user.update({
      where: { id: userId },
      data:  { password: passwordHash },
    })
  },
}
