import Link from 'next/link'
import clsx from 'clsx'
import { initials } from '@/lib/names'
import { ChevronRight } from 'lucide-react'

export function Section({ title, footer, children, className }: { title?: string; footer?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={className}>
      {title && <h2 className="section-title">{title}</h2>}
      <div className="inset-group">{children}</div>
      {footer && <p className="mx-4 mt-1.5 text-footnote text-fg-2">{footer}</p>}
    </section>
  )
}

type RowProps = {
  title: React.ReactNode
  subtitle?: React.ReactNode
  leading?: React.ReactNode
  trailing?: React.ReactNode
  href?: string
  external?: boolean
  className?: string
}

/** Linha de lista iOS: ícone opcional, título/subtítulo, acessório e chevron quando navega. */
export function Row({ title, subtitle, leading, trailing, href, external, className }: RowProps) {
  const body = (
    <div className={clsx('flex min-h-14 items-center gap-3 px-4 py-3', href && 'active:bg-surface-2', className)}>
      {leading && <div className="shrink-0">{leading}</div>}
      <div className="min-w-0 flex-1">
        <div className="text-body font-semibold">{title}</div>
        {subtitle && <div className="text-callout text-fg-2">{subtitle}</div>}
      </div>
      {trailing && <div className="shrink-0 text-subhead font-semibold text-fg-2">{trailing}</div>}
      {href && <ChevronRight size={22} strokeWidth={2.5} className="shrink-0 text-accent" aria-hidden />}
    </div>
  )
  if (!href) return <div>{body}</div>
  if (external)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="block">
        {body}
      </a>
    )
  return (
    <Link href={href} className="block">
      {body}
    </Link>
  )
}

/** Seixo colorido com ícone (ministérios e atalhos). A cor nunca aparece sozinha: sempre há texto ao lado. */
export function IconTile({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="pebble grid size-10 place-items-center text-white" style={{ background: color }}>
      {children}
    </span>
  )
}

export function EmptyState({ icon, title, children }: { icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="card pebble-card-2 flex flex-col items-center px-6 py-9 text-center">
      <div className="pebble mb-4 grid size-16 place-items-center bg-accent-soft text-on-accent-soft">{icon}</div>
      <p className="font-display text-title3 font-semibold">{title}</p>
      {children && <div className="mt-2 text-callout text-fg-2">{children}</div>}
    </div>
  )
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  return (
    <span
      className="pebble inline-grid shrink-0 place-items-center bg-accent-soft font-bold text-on-accent-soft ring-2 ring-surface"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      title={name}
      aria-hidden
    >
      {initials(name)}
    </span>
  )
}
