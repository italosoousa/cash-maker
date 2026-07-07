'use client'

import { useEffect } from 'react'
import * as Sentry from '@sentry/nextjs'

export default function GlobalError({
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
    <html lang="pt-BR">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif' }}>
        <div
          style={{
            display: 'flex',
            minHeight: '100vh',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#F0FAF4',
          }}
        >
          <div
            style={{
              maxWidth: 420,
              padding: 40,
              textAlign: 'center',
              borderRadius: 20,
              background: 'rgba(240,250,244,0.72)',
              border: '1px solid rgba(183,228,199,0.6)',
              boxShadow: '0 8px 32px rgba(45,106,79,0.10)',
            }}
          >
            <h1 style={{ fontSize: 48, fontWeight: 700, color: '#E07A5F', margin: 0 }}>
              Erro Fatal
            </h1>
            <p style={{ marginTop: 16, fontSize: 16, color: '#3D6B55' }}>
              Ocorreu um erro inesperado na aplicação.
            </p>
            <button
              onClick={reset}
              style={{
                marginTop: 24,
                padding: '10px 24px',
                borderRadius: 12,
                background: '#52B788',
                color: '#fff',
                border: 'none',
                fontSize: 14,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Tentar novamente
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
