'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  List,
  Plus,
  Landmark,
  Wallet,
  Tag,
  RefreshCw,
  PiggyBank,
  Upload,
  BarChart3,
  User,
  MoreHorizontal,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const LEFT_TABS = [
  { href: '/dashboard',    label: 'Início',      icon: LayoutDashboard },
  { href: '/transactions', label: 'Transações',  icon: List },
]

const RIGHT_TABS = [
  { href: '/categories', label: 'Categorias', icon: Tag },
]

const MORE_ITEMS = [
  { href: '/accounts',       label: 'Contas',       icon: Landmark },
  { href: '/budget',         label: 'Orçamento',    icon: Wallet },
  { href: '/fixed-expenses', label: 'Gastos Fixos', icon: RefreshCw },
  { href: '/saving-plans',   label: 'Poupança',     icon: PiggyBank },
  { href: '/reports',        label: 'Relatórios',   icon: BarChart3 },
  { href: '/importar',       label: 'Importar',     icon: Upload },
  { href: '/profile',        label: 'Perfil',       icon: User },
]

function TabItem({ href, label, icon: Icon, active }: {
  href: string
  label: string
  icon: React.ElementType
  active: boolean
}) {
  return (
    <Link href={href} className={cn('bottom-nav-item', active && 'bottom-nav-item-active')}>
      <Icon size={20} />
      <span className="text-[10px] font-medium mt-0.5">{label}</span>
    </Link>
  )
}

export function BottomNav() {
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')

  const isMoreActive = MORE_ITEMS.some(item => isActive(item.href))

  const closeMore = useCallback(() => setMoreOpen(false), [])

  useEffect(() => {
    closeMore()
  }, [pathname, closeMore])

  useEffect(() => {
    if (!moreOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') closeMore()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [moreOpen, closeMore])

  return (
    <>
      {/* Overlay */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px] lg:hidden"
          onClick={closeMore}
        />
      )}

      {/* More menu sheet */}
      <div className={cn(
        'fixed left-0 right-0 z-50 lg:hidden transition-all duration-300 ease-out',
        moreOpen
          ? 'bottom-[calc(3.5rem+env(safe-area-inset-bottom))] opacity-100 translate-y-0'
          : 'bottom-[calc(3.5rem+env(safe-area-inset-bottom))] opacity-0 translate-y-4 pointer-events-none'
      )}>
        <div className="mx-3 mb-2 rounded-2xl overflow-hidden bg-[rgba(250,250,254,0.97)] backdrop-blur-[20px] border border-[rgba(200,200,224,0.6)] shadow-[0_-8px_40px_rgba(26,26,46,0.12)]">
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-[.12em] text-[var(--gray-400)]">
              Mais opções
            </span>
            <button
              onClick={closeMore}
              className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--gray-400)] hover:text-[var(--gray-700)] hover:bg-[var(--gray-100)] transition-colors"
            >
              <X size={14} />
            </button>
          </div>
          <nav className="grid grid-cols-3 gap-1 px-3 pb-3">
            {MORE_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = isActive(href)
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    'flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl transition-all',
                    active
                      ? 'bg-[var(--gray-900)] text-white'
                      : 'text-[var(--gray-600)] hover:bg-[var(--gray-100)]'
                  )}
                >
                  <Icon size={20} />
                  <span className="text-[11px] font-medium">{label}</span>
                </Link>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Bottom nav bar */}
      <nav className="bottom-nav-shell">
        {LEFT_TABS.map(tab => (
          <TabItem key={tab.href} {...tab} active={isActive(tab.href)} />
        ))}

        {/* Botão central + */}
        <Link
          href="/transactions?new=1"
          className="flex flex-col items-center justify-center w-14 h-14 rounded-full bg-[var(--gray-900)] text-white shadow-lg shadow-black/20 -mt-5 hover:bg-[var(--gray-800)] transition-colors"
        >
          <Plus size={22} />
        </Link>

        {RIGHT_TABS.map(tab => (
          <TabItem key={tab.href} {...tab} active={isActive(tab.href)} />
        ))}

        <button
          onClick={() => setMoreOpen(v => !v)}
          className={cn(
            'bottom-nav-item',
            (moreOpen || isMoreActive) && 'bottom-nav-item-active'
          )}
        >
          <MoreHorizontal size={20} />
          <span className="text-[10px] font-medium mt-0.5">Mais</span>
        </button>
      </nav>
    </>
  )
}
