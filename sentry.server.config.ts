import * as Sentry from '@sentry/nextjs'

// Só inicializa se houver DSN — em dev/CI vira no-op.
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    // Amostragem de performance conservadora — evita custo em free tier.
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    // Não envia dados de request potencialmente sensíveis por padrão.
    sendDefaultPii: false,
  })
}
