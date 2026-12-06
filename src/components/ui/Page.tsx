'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { ChevronLeft } from 'lucide-react'
import { useBrand } from './Brand'
import { PebbleLogo } from './Logo'
import { MottoVerse, StonesMark } from './Motto'
import { AccountMenu } from './AccountMenu'

type Back = { href: string; label: string }

function BackLink({ back }: { back: Back }) {
  return (
    <Link href={back.href} className="inline-flex min-h-12 items-center gap-1 rounded-full pr-3 text-callout font-bold text-on-brand">
      <ChevronLeft size={24} strokeWidth={2.5} aria-hidden />
      <span>{back.label}</span>
    </Link>
  )
}

/**
 * Tela padrão: header da igreja com logo + versículo-lema (obrigatório em todas as telas),
 * título da tela e conteúdo. Ao rolar, aparece uma barra compacta com logo + versículo +
 * nome da tela (o versículo quebra linha, nunca é cortado).
 *
 * - `header="full"`: abas principais (nome completo da igreja, logo grande).
 * - `header="compact"`: telas internas (nome curto, logo menor).
 */
export function Page({
  title,
  subtitle,
  back,
  actions,
  children,
  wide = false,
  header,
  hideTitle = false,
}: {
  title: string
  subtitle?: React.ReactNode
  back?: Back
  actions?: React.ReactNode
  children: React.ReactNode
  wide?: boolean
  header?: 'full' | 'compact'
  /** Quando a tela já tem um título próprio no conteúdo (ex.: saudação). */
  hideTitle?: boolean
}) {
  const brand = useBrand()
  const variant = header ?? (back ? 'compact' : 'full')
  const sentinel = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(false)
  const max = wide ? 'max-w-6xl' : 'max-w-2xl'

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setCompact(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const { motto } = brand

  return (
    <div className="pb-tabbar">
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>

      {/* Barra compacta (ao rolar). O versículo aqui é cópia visual: o leitor de tela lê o do header. */}
      <div
        className={clsx(
          'brand-zone header-glass fixed inset-x-0 top-0 z-30 shadow-[var(--shadow-md)] transition-[opacity,transform] duration-200',
          compact ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0',
        )}
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
        inert={!compact}
        data-testid="header-compact"
      >
        <div className={clsx('mx-auto flex min-h-14 items-center gap-2 px-3 py-1.5', max)}>
          {back && (
            <Link href={back.href} className="grid size-12 shrink-0 place-items-center rounded-full text-on-brand">
              <ChevronLeft size={26} strokeWidth={2.5} aria-hidden />
              <span className="sr-only">Voltar para {back.label}</span>
            </Link>
          )}
          <PebbleLogo src={brand.logoUrl} size={32} />
          <div className="min-w-0 flex-1 py-0.5" aria-hidden>
            {motto.enabled && <p className="font-display text-motto-compact italic text-verse [text-wrap:balance]">“{motto.text}”</p>}
            <p className="text-footnote font-bold text-verse-ref">
              {motto.enabled && <span>{motto.referenceShort} · </span>}
              <span className="text-on-brand">{title}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {actions}
            <AccountMenu showName={false} />
          </div>
        </div>
      </div>

      {/* Header expandido (no fluxo da página) */}
      <header
        role="banner"
        className={clsx('brand-zone relative overflow-hidden bg-brand', brand.texture === 'stone' && 'texture-stone')}
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        {brand.watermark === 'stones' && (
          <StonesMark size={variant === 'full' ? 150 : 110} className="pointer-events-none absolute -right-4 bottom-[-18px] text-white opacity-[0.07]" />
        )}
        <div className={clsx('relative mx-auto px-4 pb-5', max)}>
          <div className="flex min-h-14 items-center gap-2 pt-1">
            {back ? <BackLink back={back} /> : <span className="flex-1" />}
            {back && <span className="flex-1" />}
            {actions}
            <AccountMenu />
          </div>
          <div className={clsx('flex items-center gap-3', variant === 'full' ? 'mt-1' : 'mt-0')}>
            <PebbleLogo src={brand.logoUrl} size={variant === 'full' ? 56 : 40} priority />
            <p className={clsx('font-display font-semibold leading-tight', variant === 'full' ? 'text-title2' : 'text-headline')}>
              {variant === 'full' ? brand.name : brand.shortName}
            </p>
          </div>
          <MottoVerse motto={motto} className={variant === 'full' ? 'mt-4' : 'mt-3'} />
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className={clsx('mx-auto px-4 outline-none', max)}>
        <div ref={sentinel} className={clsx(hideTitle ? 'pt-2' : 'pb-2 pt-6')}>
          <h1 className={clsx('font-display text-large-title font-semibold', hideTitle && 'sr-only')}>{title}</h1>
          {subtitle && !hideTitle && <div className="mt-1 text-callout text-fg-2">{subtitle}</div>}
        </div>
        <div className="animate-in">{children}</div>
      </main>
    </div>
  )
}
