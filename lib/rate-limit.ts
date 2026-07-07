import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

/**
 * Rate limiting distribuído via Upstash Redis.
 *
 * Em serverless (Vercel) cada request pode cair numa instância diferente, então
 * um contador em memória não protege de verdade — o estado precisa ser
 * compartilhado. O Upstash resolve isso com um store Redis acessível via REST
 * (compatível com edge runtime, usado pelo middleware).
 *
 * Sem as variáveis de ambiente configuradas (dev/CI), o rate limit fica
 * DESATIVADO — todas as chamadas passam. Nunca cai para um Map local.
 */
const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null

if (!redis && process.env.NODE_ENV === 'production') {
  console.warn(
    '[rate-limit] Upstash não configurado — rate limiting DESATIVADO em produção. ' +
      'Defina UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN.',
  )
}

// Um Ratelimit por combinação (limit + janela). Reaproveitado entre requests.
const limiters = new Map<string, Ratelimit>()

function getLimiter(limit: number, windowMs: number): Ratelimit {
  const cacheKey = `${limit}:${windowMs}`
  const cached = limiters.get(cacheKey)
  if (cached) return cached

  const limiter = new Ratelimit({
    redis: redis!,
    limiter: Ratelimit.slidingWindow(limit, `${windowMs} ms`),
    prefix: 'cashmaker:rl',
    analytics: false,
  })
  limiters.set(cacheKey, limiter)
  return limiter
}

export async function rateLimit(
  key: string,
  { limit = 10, windowMs = 60_000 }: { limit?: number; windowMs?: number } = {},
): Promise<{ success: boolean; remaining: number }> {
  // Sem Redis configurado: rate limit desativado (dev/CI).
  if (!redis) return { success: true, remaining: limit }

  try {
    const { success, remaining } = await getLimiter(limit, windowMs).limit(key)
    return { success, remaining }
  } catch (err) {
    // Falha no Redis não deve derrubar o request — fail-open com log.
    console.error('[rate-limit] erro ao consultar Upstash:', err)
    return { success: true, remaining: limit }
  }
}
