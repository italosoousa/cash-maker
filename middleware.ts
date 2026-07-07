import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'

const PUBLIC_ROUTES = ['/login', '/register']
const AUTH_ROUTES = ['/login', '/register']
const RATE_LIMITED_API = ['/api/auth/callback/credentials', '/api/auth/signin']

async function checkApiRateLimit(req: NextRequest): Promise<NextResponse | null> {
  const { pathname } = req.nextUrl
  const isRateLimited = RATE_LIMITED_API.some((r) => pathname.startsWith(r))
  if (!isRateLimited) return null

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const { success } = await rateLimit(`auth:${ip}`, { limit: 10, windowMs: 60_000 })

  if (!success) {
    return NextResponse.json(
      { error: 'Muitas tentativas. Aguarde um momento.' },
      { status: 429 },
    )
  }
  return null
}

export default auth(async (req) => {
  const { pathname } = req.nextUrl
  const isLoggedIn = !!req.auth

  const rateLimitResponse = await checkApiRateLimit(req)
  if (rateLimitResponse) return rateLimitResponse

  // Rotas de API cuidam da própria autenticação — redirecionar para /login
  // quebraria o fluxo do NextAuth (/api/auth/callback, /api/auth/session etc.)
  if (pathname.startsWith('/api')) {
    return NextResponse.next()
  }

  const isPublic = PUBLIC_ROUTES.some((r) => pathname.startsWith(r))
  const isAuthRoute = AUTH_ROUTES.some((r) => pathname.startsWith(r))

  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  if (!isPublic && !isLoggedIn) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.svg|.*\\.png).*)',
  ],
}
