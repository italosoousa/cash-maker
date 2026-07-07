import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--green-air)]">
      <div className="glass-card mx-4 max-w-md p-10 text-center">
        <h1 className="font-display text-6xl font-bold text-[var(--green-deep)]">404</h1>
        <p className="mt-4 font-sans text-lg text-[var(--ink-mid)]">
          Página não encontrada
        </p>
        <p className="mt-2 font-sans text-sm text-[var(--ink-soft)]">
          A página que você procura não existe ou foi movida.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block rounded-[12px] bg-[var(--green-mid)] px-6 py-3 font-sans font-medium text-white transition-opacity hover:opacity-90"
        >
          Voltar ao Dashboard
        </Link>
      </div>
    </div>
  )
}
