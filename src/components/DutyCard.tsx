'use client'

import Link from 'next/link'
import { useOptimistic, useTransition } from 'react'
import clsx from 'clsx'
import { Bell, BellOff, ChevronRight, Star } from 'lucide-react'
import { toggleFavoriteAction, toggleReminderAction } from '@/app/app/actions'
import { Icon } from './ui/Icon'

export type DutyCardData = {
  key: string
  href: string
  dateLabel: string
  relative: string
  ministryName: string
  ministryColor: string
  ministryIcon: string
  roles: string[]
  timeLabel?: string
  note?: string
  favorite: boolean
  reminder: boolean
}

/** Ministério sempre com ícone + nome (nunca só cor). */
export function MinistryBadge({ name, color, icon, size = 'md' }: { name: string; color: string; icon: string; size?: 'sm' | 'md' }) {
  return (
    <span className="inline-flex items-center gap-2 font-bold">
      <span className={clsx('pebble grid shrink-0 place-items-center text-white', size === 'sm' ? 'size-7' : 'size-9')} style={{ background: color }}>
        <Icon name={icon} size={size === 'sm' ? 15 : 18} strokeWidth={2.5} />
      </span>
      <span className={size === 'sm' ? 'text-subhead' : 'text-callout'}>{name}</span>
    </span>
  )
}

/** Botões ⭐ e 🔔 com texto (nunca só ícone), atualizados na hora. */
export function DutyButtons({ d, size = 'md' }: { d: Pick<DutyCardData, 'key' | 'favorite' | 'reminder'>; size?: 'sm' | 'md' }) {
  const [pending, start] = useTransition()
  const [fav, setFav] = useOptimistic(d.favorite)
  const [rem, setRem] = useOptimistic(d.reminder)
  // cada botão pede ~11rem: se não couberem lado a lado, empilham (sem quebrar o rótulo)
  const cls = clsx('btn btn-tinted grow basis-44 whitespace-nowrap', size === 'sm' && 'btn-sm')
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={rem}
        disabled={pending}
        className={cls}
        onClick={() =>
          start(async () => {
            setRem(!rem)
            await toggleReminderAction(d.key)
          })
        }
      >
        {rem ? <Bell size={20} className="fill-current" aria-hidden /> : <BellOff size={20} aria-hidden />}
        {rem ? 'Lembrete ativo' : 'Sem lembrete'}
      </button>
      <button
        type="button"
        aria-pressed={fav}
        disabled={pending}
        className={cls}
        onClick={() =>
          start(async () => {
            setFav(!fav)
            await toggleFavoriteAction(d.key)
          })
        }
      >
        <Star size={20} className={fav ? 'fill-[var(--highlight)] text-highlight' : undefined} aria-hidden />
        {fav ? 'Destacada' : 'Destacar'}
      </button>
    </div>
  )
}

/** "Sua próxima escala": card grande em forma de seixo. */
export function NextDutyCard({ d }: { d: DutyCardData }) {
  const today = d.relative === 'Hoje'
  return (
    <article className="card pebble-card-1 relative overflow-hidden border-2 !border-[var(--a-300)] p-5 shadow-[var(--shadow-md)]">
      {today && <p className="tag mb-3">É hoje! {d.timeLabel}</p>}
      <MinistryBadge name={d.ministryName} color={d.ministryColor} icon={d.ministryIcon} />
      <p className="mt-3 font-display text-title1 font-semibold">{d.dateLabel}</p>
      <p className="text-headline font-bold">
        {[d.timeLabel, !today ? d.relative.toLowerCase() : null].filter(Boolean).join(' · ')}
      </p>
      <p className="mt-2 text-body">
        <span className="text-fg-2">Você é: </span>
        <strong>{d.roles.join(', ')}</strong>
      </p>
      {d.note && <p className="tag mt-2">{d.note}</p>}
      <Link href={d.href} className="btn btn-filled mt-4 w-full">
        Ver detalhes <ChevronRight size={20} strokeWidth={2.5} aria-hidden />
      </Link>
      <div className="mt-2">
        <DutyButtons d={d} />
      </div>
    </article>
  )
}

/** Card de escala comum (listas). O card inteiro abre o detalhe; as ações têm botões próprios. */
export function DutyCard({ d, compact = false }: { d: DutyCardData; compact?: boolean }) {
  return (
    <article className="card overflow-hidden">
      <Link href={d.href} className="flex items-start gap-3 p-4 active:bg-surface-2">
        <div className="min-w-0 flex-1">
          <MinistryBadge name={d.ministryName} color={d.ministryColor} icon={d.ministryIcon} size="sm" />
          <p className="mt-2 text-headline font-bold">{d.dateLabel}</p>
          <p className="text-callout text-fg-2">
            {[d.timeLabel, d.relative].filter(Boolean).join(' · ')}
          </p>
          <p className="mt-1 text-callout">{d.roles.join(', ')}</p>
          {d.note && <p className="tag mt-2">{d.note}</p>}
        </div>
        <span className="mt-1 flex shrink-0 items-center gap-0.5 text-subhead font-bold text-accent">
          Ver <ChevronRight size={20} strokeWidth={2.5} aria-hidden />
        </span>
      </Link>
      {!compact && (
        <div className="border-t border-line px-4 py-3">
          <DutyButtons d={d} size="sm" />
        </div>
      )}
    </article>
  )
}
