import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  NEXTAUTH_SECRET: z.string().min(16),
  NEXTAUTH_URL: z.string().url().optional(),
  AUTH_SECRET: z.string().min(16),
  CRON_SECRET: z.string().min(16).optional(),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // Rate limiting (Upstash Redis) — opcional; sem eles o rate limit fica desativado
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),

  // Observabilidade (Sentry) — opcional; sem DSN o Sentry não é inicializado
  SENTRY_DSN: z.string().url().optional(),
  NEXT_PUBLIC_SENTRY_DSN: z.string().url().optional(),
})

function validateEnv() {
  const parsed = envSchema.safeParse(process.env)

  if (!parsed.success) {
    console.error('❌ Variáveis de ambiente inválidas:')
    console.error(parsed.error.flatten().fieldErrors)
    throw new Error('Variáveis de ambiente obrigatórias não configuradas. Veja .env.example')
  }

  return parsed.data
}

export const env = validateEnv()
