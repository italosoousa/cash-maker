import { z } from 'zod'

jest.mock('@/lib/auth', () => ({ auth: jest.fn() }))
jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }))

import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'
import { NotFound } from '@/lib/errors'
import { auth } from '@/lib/auth'

const authMock = auth as unknown as jest.Mock

describe('handleRoute — tratamento de erro centralizado', () => {
  it('mapeia ApiError para o status correspondente', async () => {
    const handler = handleRoute(async () => {
      throw NotFound('Não achei')
    })
    const res = await handler()
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'Não achei' })
  })

  it('mapeia ZodError para 400', async () => {
    const handler = handleRoute(async () => {
      z.string().parse(123)
      return ok(null)
    })
    const res = await handler()
    expect(res.status).toBe(400)
  })

  it('mapeia erro inesperado para 500 sem vazar a mensagem', async () => {
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    const handler = handleRoute(async () => {
      throw new Error('detalhe interno sensível')
    })
    const res = await handler()
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Erro interno do servidor' })
    errSpy.mockRestore()
  })
})

describe('requireUserId', () => {
  beforeEach(() => authMock.mockReset())

  it('lança 401 quando não há sessão', async () => {
    authMock.mockResolvedValue(null)
    await expect(requireUserId()).rejects.toMatchObject({ status: 401 })
  })

  it('retorna o userId da sessão autenticada', async () => {
    authMock.mockResolvedValue({ user: { id: 'user-1' } })
    await expect(requireUserId()).resolves.toBe('user-1')
  })
})

describe('parseBody', () => {
  const schema = z.object({ name: z.string() })

  it('retorna os dados quando válidos', async () => {
    const req = new Request('http://x', { method: 'POST', body: JSON.stringify({ name: 'ok' }) })
    await expect(parseBody(req, schema)).resolves.toEqual({ name: 'ok' })
  })

  it('lança 400 quando o body é inválido', async () => {
    const req = new Request('http://x', { method: 'POST', body: JSON.stringify({}) })
    await expect(parseBody(req, schema)).rejects.toMatchObject({ status: 400 })
  })
})
