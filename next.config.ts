import type { NextConfig } from 'next'
import { withSentryConfig } from '@sentry/nextjs'

/**
 * Content-Security-Policy.
 *
 * Usa 'unsafe-inline'/'unsafe-eval' em scripts porque o App Router injeta
 * scripts inline de bootstrap/hydration sem nonce. É uma baseline funcional e
 * muito melhor que ausência de CSP; endurecer com nonce é um follow-up.
 * connect-src libera o ingest do Sentry (relatórios de erro do browser).
 */
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.sentry.io",
  "frame-src 'self' https://accounts.google.com",
]
  .join('; ')

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: [
        'localhost:3000',
        ...(process.env.VERCEL_URL ? [process.env.VERCEL_URL] : []),
        ...(process.env.NEXTAUTH_URL
          ? [process.env.NEXTAUTH_URL.replace(/^https?:\/\//, '')]
          : []),
      ],
    },
  },
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
        {
          key: 'Permissions-Policy',
          value: 'camera=(), microphone=(), geolocation=()',
        },
      ],
    },
  ],
}

// withSentryConfig só faz upload de source maps quando org/project/authToken
// estão presentes; sem eles, apenas envolve a config sem efeitos colaterais.
export default withSentryConfig(nextConfig, {
  silent: !process.env.CI,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  widenClientFileUpload: true,
})
