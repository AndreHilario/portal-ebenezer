'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState, useTransition } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import { CalendarDays, ChevronDown, Globe, LayoutDashboard, LogIn, LogOut, Moon, Settings, Smartphone, Sun, UserRound } from 'lucide-react'
import { logoutAction } from '@/app/entrar/actions'
import { setAppearanceAction } from '@/app/_actions/appearance'
import { applyThemeMode } from '@/components/theme-client'
import { firstName, initials } from '@/lib/names'
import { useViewer } from './Brand'
import { TextSizeControl } from './TextSize'

/**
 * Menu da conta no header (canto direito): avatar + primeiro nome. Abre um painel ancorado
 * ao botão com atalhos, preferências rápidas (tamanho do texto, claro/escuro) e "Sair".
 * Padrão "disclosure": Esc ou toque fora fecham e o foco volta ao botão. O painel vai para
 * o <body> (portal) para não ser cortado pelo vidro do header.
 */
export function AccountMenu({ showName = true }: { showName?: boolean }) {
  const viewer = useViewer()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [top, setTop] = useState(0)
  const [right, setRight] = useState(8)
  const btn = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()

  const close = useCallback((focusButton = false) => {
    setOpen(false)
    if (focusButton) btn.current?.focus()
  }, [])

  const toggle = () => {
    if (!open && btn.current) {
      const r = btn.current.getBoundingClientRect()
      setTop(r.bottom + 8)
      setRight(Math.max(8, window.innerWidth - r.right))
    }
    setOpen((o) => !o)
  }

  // fecha ao trocar de página
  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    panel.current?.querySelector<HTMLElement>('a, button')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(true)
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) close()
    }
    const onResize = () => close()
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('resize', onResize)
    }
  }, [open, close])

  const inAdmin = pathname.startsWith('/admin') || pathname.startsWith('/platform')
  const label = viewer ? firstName(viewer.name) : 'Entrar'

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={toggle}
        className={clsx(
          'flex min-h-12 min-w-12 items-center gap-1.5 rounded-full bg-white/15 p-1 text-on-brand transition-colors hover:bg-white/25',
          showName && 'pr-3',
          open && 'bg-white/25',
        )}
      >
        <span className="pebble grid size-10 shrink-0 place-items-center bg-white font-bold text-[var(--p-700)]" aria-hidden>
          {viewer ? <span className="text-callout">{initials(viewer.name)}</span> : <UserRound size={22} strokeWidth={2.5} />}
        </span>
        {showName && <span className="hidden whitespace-nowrap text-subhead font-bold min-[380px]:inline">{label}</span>}
        {showName && <ChevronDown size={18} strokeWidth={2.5} aria-hidden className={clsx('hidden transition-transform min-[380px]:block', open && 'rotate-180')} />}
        <span className="sr-only">{viewer ? `Menu da conta de ${viewer.name}` : 'Entrar e preferências'}</span>
      </button>

      {open &&
        createPortal(
          <div
            ref={panel}
            id={id}
            role="region"
            aria-label={viewer ? `Conta de ${viewer.name}` : 'Entrar e preferências'}
            className="animate-settle fixed z-50 flex flex-col overflow-y-auto rounded-[var(--radius-lg)] border border-line bg-surface text-fg shadow-[var(--shadow-lg)] max-sm:left-2"
            style={{ top, right, width: 'min(22rem, calc(100vw - 1rem))', maxHeight: `calc(100dvh - ${top}px - 1rem)` }}
            onBlur={(e) => {
              const next = e.relatedTarget as Node | null
              if (next && !panel.current?.contains(next) && !btn.current?.contains(next)) close()
            }}
          >
            {viewer && (
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <span className="pebble grid size-12 shrink-0 place-items-center bg-accent-soft text-headline font-bold text-on-accent-soft" aria-hidden>
                  {initials(viewer.name)}
                </span>
                <div className="min-w-0">
                  <p className="text-headline font-bold">{viewer.name}</p>
                  <p className="text-subhead text-fg-2">{viewer.kind === 'superadmin' ? 'Super admin' : viewer.canAdmin ? 'Membro e liderança' : 'Membro'}</p>
                </div>
              </div>
            )}

            <nav aria-label="Atalhos da conta" className="py-1">
              {!viewer && <MenuLink href="/entrar" icon={<LogIn size={22} aria-hidden />} strong>Entrar</MenuLink>}
              {viewer?.kind === 'member' && (
                <>
                  {inAdmin && <MenuLink href="/app" icon={<Smartphone size={22} aria-hidden />}>Área do membro</MenuLink>}
                  <MenuLink href="/app/agenda" icon={<CalendarDays size={22} aria-hidden />}>Minhas escalas</MenuLink>
                  <MenuLink href="/app/perfil" icon={<UserRound size={22} aria-hidden />}>Meu perfil</MenuLink>
                </>
              )}
              {viewer && (
                <MenuLink href={viewer.kind === 'member' ? '/app/perfil#preferencias' : '/admin/mais'} icon={<Settings size={22} aria-hidden />}>
                  Configurações
                </MenuLink>
              )}
              {viewer?.canAdmin && !inAdmin && <MenuLink href="/admin" icon={<LayoutDashboard size={22} aria-hidden />}>Administração</MenuLink>}
              {pathname !== '/' && <MenuLink href="/" icon={<Globe size={22} aria-hidden />}>Site da igreja</MenuLink>}
            </nav>

            <section aria-labelledby={`${id}-prefs`} className="border-t border-line px-4 py-3">
              <h2 id={`${id}-prefs`} className="eyebrow mb-2">
                Tamanho do texto
              </h2>
              <TextSizeControl compact />
              <ThemeSwitch />
            </section>

            {viewer && (
              <form action={logoutAction} className="border-t border-line p-2">
                <button type="submit" className="flex min-h-12 w-full items-center gap-3 rounded-[var(--radius-sm)] px-3 text-body font-bold text-danger hover:bg-surface-2">
                  <LogOut size={22} aria-hidden /> Sair
                </button>
              </form>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

function MenuLink({ href, icon, children, strong }: { href: string; icon: React.ReactNode; children: React.ReactNode; strong?: boolean }) {
  return (
    <Link href={href} className={clsx('mx-2 flex min-h-12 items-center gap-3 rounded-[var(--radius-sm)] px-3 text-body hover:bg-surface-2', strong ? 'font-bold text-accent' : 'font-semibold')}>
      <span className="text-accent">{icon}</span>
      {children}
    </Link>
  )
}

/** Claro / Escuro em dois botões grandes (rádio). */
function ThemeSwitch() {
  const [dark, setDark] = useState(false)
  const [, start] = useTransition()
  useEffect(() => setDark(document.documentElement.dataset.mode === 'dark'), [])
  const pick = (d: boolean) => {
    setDark(d)
    const mode = d ? 'dark' : 'light'
    applyThemeMode(mode)
    start(() => setAppearanceAction(mode))
  }
  return (
    <div role="radiogroup" aria-label="Claro ou escuro" className="mt-3 grid grid-cols-2 gap-2">
      {[
        { d: false, label: 'Claro', icon: <Sun size={20} aria-hidden /> },
        { d: true, label: 'Escuro', icon: <Moon size={20} aria-hidden /> },
      ].map((o) => (
        <button
          key={o.label}
          type="button"
          role="radio"
          aria-checked={dark === o.d}
          onClick={() => pick(o.d)}
          className={clsx(
            'flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-sm)] border-2 text-callout font-bold',
            dark === o.d ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-line text-fg',
          )}
        >
          {o.icon} {o.label}
        </button>
      ))}
    </div>
  )
}
