export async function register() {
  // Valida variáveis de ambiente obrigatórias no boot.
  await import('@/lib/env')

  // Inicializa o Sentry no runtime correto (no-op sem SENTRY_DSN).
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config')
  }
  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config')
  }
}

// Captura erros de request (Server Components, route handlers) no Sentry.
export { captureRequestError as onRequestError } from '@sentry/nextjs'
