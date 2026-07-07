'use client'

import { useEffect } from 'react'
import * as Sentry from '@sentry/nextjs'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--green-air)]">
      <div className="glass-card mx-4 max-w-md p-10 text-center">
        <h1 className="font-display text-5xl font-bold text-[var(--status-err)]">Erro</h1>
        <p className="mt-4 font-sans text-lg text-[var(--ink-mid)]">
          Algo deu errado ao carregar esta página.
        </p>
        <p className="mt-2 font-sans text-sm text-[var(--ink-soft)]">
          Tente novamente ou volte ao dashboard.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={reset}
            className="rounded-[12px] border border-[var(--green-mist)] bg-white px-5 py-2.5 font-sans font-medium text-[var(--green-deep)] transition-opacity hover:opacity-80"
          >
            Tentar novamente
          </button>
          <a
            href="/dashboard"
            className="rounded-[12px] bg-[var(--green-mid)] px-5 py-2.5 font-sans font-medium text-white transition-opacity hover:opacity-90"
          >
            Dashboard
          </a>
        </div>
      </div>
    </div>
  )
}
