'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { Icon } from './Icon'

export type TabItem = {
  href: string
  label: string
  icon: string
  badge?: number
  exact?: boolean
  /** Nome completo lido pelo leitor de tela (contém o rótulo visível). */
  srLabel?: string
}

/**
 * Tab bar flutuante em cápsula (vidro só aqui). Não encolhe ao rolar: ícone + rótulo sempre
 * visíveis. A palavra nunca quebra no meio: em telas estreitas com texto grande o rótulo é limitado
 * a ~17px (acima do mínimo de 15px) e cada aba ocupa a largura que o seu rótulo pede.
 */
export function TabBar({ items }: { items: TabItem[] }) {
  const pathname = usePathname()

  const isActive = (it: TabItem) => (it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(it.href + '/'))
  // o item ativo é o de href mais longo que casa com a rota (ex.: /app/agenda vence /app)
  let activeIndex = -1
  items.forEach((it, i) => {
    if (isActive(it) && (activeIndex < 0 || it.href.length > items[activeIndex].href.length)) activeIndex = i
  })

  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 z-40 px-1.5 min-[360px]:px-2.5" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 0.5rem)' }}>
      <ul className="glass mx-auto flex max-w-lg items-stretch gap-0.5 rounded-[28px] p-1 min-[360px]:gap-1 min-[360px]:p-1.5">
        {items.map((it, i) => {
          const active = i === activeIndex
          return (
            <li key={it.href} className="flex-auto basis-0">
              <Link
                href={it.href}
                aria-current={active ? 'page' : undefined}
                aria-label={it.srLabel ? `${it.srLabel}${it.badge ? `, ${it.badge} novos` : ''}` : undefined}
                className={clsx(
                  'flex h-full min-h-16 flex-col items-center justify-center gap-0.5 rounded-[22px] px-0.5 py-1.5 text-center transition-colors duration-200 active:scale-[0.97]',
                  active ? 'bg-accent-soft text-on-accent-soft' : 'text-fg-2',
                )}
              >
                <span className="relative">
                  <Icon name={it.icon} size={24} strokeWidth={active ? 2.5 : 2.25} />
                  {!!it.badge && (
                    <span className="absolute -right-3 -top-2 min-w-6 rounded-full bg-[var(--t-700)] px-1 text-center text-caption2 font-bold leading-6 text-white" aria-hidden>
                      {it.badge > 9 ? '9+' : it.badge}
                    </span>
                  )}
                </span>
                <span className={clsx('tab-label whitespace-nowrap leading-tight', active ? 'font-bold' : 'font-semibold')}>{it.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
