import * as Sentry from '@sentry/nextjs'

// Sentry no browser. Usa a variável pública (exposta ao cliente).
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
  })
}

// Necessário para instrumentar navegação do App Router.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
