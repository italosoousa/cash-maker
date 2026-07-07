import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'
import * as Sentry from '@sentry/nextjs'
import { auth } from '@/lib/auth'
import { ApiError } from '@/lib/errors'

export { ApiError } from '@/lib/errors'

/**
 * Garante que há sessão autenticada e retorna o userId.
 * `userId` vem SEMPRE da sessão — nunca do body (RN03).
 */
export async function requireUserId(): Promise<string> {
  const session = await auth()
  if (!session?.user?.id) throw new ApiError(401, 'Não autorizado')
  return session.user.id
}

/**
 * Faz parse do body JSON e valida com Zod. Lança ApiError(400) em qualquer falha.
 * Retorna o tipo de SAÍDA do schema (`z.output`), então `.default()` já vem aplicado.
 */
export async function parseBody<S extends z.ZodTypeAny>(
  request: Request,
  schema: S,
): Promise<z.output<S>> {
  const body = await request.json().catch(() => {
    throw new ApiError(400, 'Corpo da requisição inválido')
  })
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.errors[0]?.message ?? 'Dados inválidos')
  }
  return parsed.data
}

/** Resposta de sucesso padronizada: `{ data }`. */
export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status })
}

/** Converte qualquer erro em resposta `{ error }` com o status apropriado. */
function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message }, { status: err.status })
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: err.errors[0]?.message ?? 'Dados inválidos' },
      { status: 400 },
    )
  }
  // Erro inesperado → 500. Reporta ao Sentry (no-op sem DSN) e loga no servidor.
  Sentry.captureException(err)
  console.error('[api] erro não tratado:', err)
  return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
}

/**
 * Envolve um route handler com tratamento de erro centralizado.
 * ZodError → 400, ApiError → status, resto → 500 (+ Sentry).
 *
 *   export const GET = handleRoute(async (request) => {
 *     const userId = await requireUserId()
 *     return ok(await service.getAll(userId))
 *   })
 */
export function handleRoute<Args extends unknown[]>(
  fn: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args)
    } catch (err) {
      return toErrorResponse(err)
    }
  }
}
