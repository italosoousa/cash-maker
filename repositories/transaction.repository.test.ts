import { mockDeep, mockReset, type DeepMockProxy } from 'jest-mock-extended'
import type { PrismaClient } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { transactionRepository } from '@/repositories/transaction.repository'

jest.mock('@/lib/prisma', () => ({
  prisma: mockDeep<PrismaClient>(),
}))

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>

beforeEach(() => {
  mockReset(prismaMock)
})

/**
 * RN03 — isolamento de dados: TODA query deve filtrar por userId.
 * RN02 — soft delete: queries de leitura devem filtrar deletedAt: null.
 * Estes testes travam esse contrato no nível do repositório.
 */
describe('transactionRepository — isolamento por usuário', () => {
  it('findById filtra por userId E deletedAt:null (nunca lê de outro usuário)', async () => {
    ;(prismaMock.transaction.findFirst as jest.Mock).mockResolvedValue(null)

    await transactionRepository.findById('tx-1', 'user-1')

    expect(prismaMock.transaction.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'tx-1', userId: 'user-1', deletedAt: null },
      }),
    )
  })

  it('findAllByUser sempre injeta userId e deletedAt:null no where', async () => {
    ;(prismaMock.transaction.findMany as jest.Mock).mockResolvedValue([])
    ;(prismaMock.transaction.count as jest.Mock).mockResolvedValue(0)
    ;(prismaMock.transaction.groupBy as jest.Mock).mockResolvedValue([])

    await transactionRepository.findAllByUser('user-42', {
      type: 'ALL',
      page: 1,
      limit: 10,
    } as Parameters<typeof transactionRepository.findAllByUser>[1])

    const arg = (prismaMock.transaction.findMany as jest.Mock).mock.calls[0][0]
    expect(arg.where).toMatchObject({ userId: 'user-42', deletedAt: null })
  })

  it('softDelete escopa a atualização pelo userId dono', async () => {
    ;(prismaMock.transaction.update as jest.Mock).mockResolvedValue({})

    await transactionRepository.softDelete('tx-9', 'user-9')

    expect(prismaMock.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'tx-9', userId: 'user-9' } }),
    )
  })
})
