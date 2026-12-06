import Link from 'next/link'
import clsx from 'clsx'
import { CalendarPlus, ChevronLeft, ChevronRight, Star } from 'lucide-react'
import { getTenant, requireMember, today } from '@/server/context'
import { addDays, capitalize, longDate, monthLabel, monthName, nextMonth, parseLocalDate, weekdayName } from '@/server/domain/dates'
import { db } from '@/server/services/base'
import { listSchedules } from '@/server/services/schedules'
import { memberDutyCards, type MemberDuty } from '@/server/views'
import { Page } from '@/components/ui/Page'
import { EmptyState, Row, Section, IconTile } from '@/components/ui/List'
import { Icon } from '@/components/ui/Icon'
import { StonesMark } from '@/components/ui/Motto'
import { DutyCard, MinistryBadge } from '@/components/DutyCard'

export const metadata = { title: 'Minhas escalas' }

/** Marco da linha do tempo: pedra vazia (a cumprir) ou marcada (cumprida). */
function Stone({ done }: { done: boolean }) {
  return (
    <span
      className={clsx('pebble relative z-10 mt-1 block size-6 shrink-0 border-[3px]', done ? 'animate-settle border-[var(--a-500)] bg-[var(--a-400)]' : 'border-accent bg-surface')}
      aria-hidden
    />
  )
}

function TimelineItem({ c, done }: { c: MemberDuty; done: boolean }) {
  return (
    <li className="relative flex gap-3 pb-4">
      <Stone done={done} />
      <Link href={c.href} className="card min-w-0 flex-1 p-4 active:bg-surface-2">
        <span className="sr-only">{done ? 'Serviço cumprido: ' : 'A cumprir: '}</span>
        <p className="text-headline font-bold">{c.dateLabel}</p>
        <p className="text-callout text-fg-2">{[c.timeLabel, c.relative].filter(Boolean).join(' · ')}</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <MinistryBadge name={c.ministryName} color={c.ministryColor} icon={c.ministryIcon} size="sm" />
          {c.favorite && (
            <span className="tag">
              <Star size={15} className="fill-current" aria-hidden /> Destacada
            </span>
          )}
        </div>
        <p className="mt-1 text-callout">{c.roles.join(', ')}</p>
      </Link>
    </li>
  )
}

export default async function MyDutiesPage({ searchParams }: PageProps<'/app/agenda'>) {
  const sp = await searchParams
  const actor = await requireMember()
  const tenant = await getTenant()
  const t = today(tenant)
  const view = sp.v === 'calendario' ? 'calendario' : 'linha'
  const onlyFav = sp.f === 'destacadas'
  const month = typeof sp.m === 'string' && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : t.slice(0, 7)
  const selected = typeof sp.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) ? sp.d : undefined
  const showAllPast = sp.antes === '1'

  const [allCards, schedules, ministries] = await Promise.all([memberDutyCards(actor.person.id), listSchedules({ month }), db().list(tenant.id, 'ministries')])
  const cards = onlyFav ? allCards.filter((c) => c.favorite) : allCards
  const mmap = new Map(ministries.map((m) => [m.id, m]))
  const q = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams(
      Object.entries({ v: view, f: onlyFav ? 'destacadas' : undefined, m: view === 'calendario' ? month : undefined, ...o }).filter(([, v]) => v) as [string, string][],
    )
    return `/app/agenda?${p}`
  }

  // linha do tempo: próximas (pedra vazia) e "até aqui" (pedra marcada), por mês
  const upcoming = cards.filter((c) => !c.past)
  const past = cards.filter((c) => c.past).reverse()
  const pastByMonth = new Map<string, MemberDuty[]>()
  for (const c of past) pastByMonth.set(c.date.slice(0, 7), [...(pastByMonth.get(c.date.slice(0, 7)) ?? []), c])
  const pastMonths = [...pastByMonth].slice(0, showAllPast ? undefined : 2)

  // calendário
  const inMonth = cards.filter((c) => c.date.startsWith(month) || (c.endDate ?? '').startsWith(month))
  const first = `${month}-01`
  const start = addDays(first, -parseLocalDate(first).getUTCDay())
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const weeks = days[35].startsWith(month) ? 6 : 5
  const covers = (day: string) => inMonth.filter((c) => c.date === day || (c.endDate && c.date <= day && c.endDate >= day))
  const dayCards = selected ? covers(selected) : []
  const legend = [...new Map(inMonth.map((c) => [c.ministryName, c])).values()]

  return (
    <Page title="Minhas escalas">
      <div role="tablist" aria-label="Forma de ver" className="grid grid-cols-2 gap-2">
        {(
          [
            ['linha', 'Linha do tempo'],
            ['calendario', 'Calendário'],
          ] as const
        ).map(([v, label]) => (
          <Link key={v} href={q({ v, m: v === 'calendario' ? month : undefined })} role="tab" aria-selected={view === v} className={clsx('chip justify-center', view === v && '!border-accent !bg-accent !text-on-accent')}>
            {label}
          </Link>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href={q({ f: undefined })} className="chip" aria-current={!onlyFav ? 'page' : undefined}>
          Todas
        </Link>
        <Link href={q({ f: 'destacadas' })} className="chip" aria-current={onlyFav ? 'page' : undefined}>
          <Star size={18} aria-hidden /> Destacadas
        </Link>
      </div>

      {view === 'linha' ? (
        <>
          <h2 className="section-title">Próximas</h2>
          {upcoming.length ? (
            <ol className="relative before:absolute before:bottom-6 before:left-[11px] before:top-3 before:w-0.5 before:bg-line">
              {upcoming.map((c) => (
                <TimelineItem key={c.key} c={c} done={false} />
              ))}
            </ol>
          ) : (
            <EmptyState icon={<StonesMark size={34} />} title={onlyFav ? 'Nenhuma escala destacada' : 'Nenhuma escala marcada'}>
              {onlyFav ? 'Toque em “Destacar” numa escala para encontrá-la aqui.' : 'Quando o líder publicar uma escala com o seu nome, ela aparece aqui.'}
            </EmptyState>
          )}

          <div className="mt-8 flex items-center gap-3" role="presentation">
            <span className="h-px flex-1 bg-line" />
            <h2 className="font-display text-title3 font-semibold text-celebrate">Até aqui</h2>
            <span className="h-px flex-1 bg-line" />
          </div>
          {tenant.motto.enabled && <p className="mt-1 text-center font-display text-callout italic text-fg-2">{tenant.motto.text}</p>}

          {pastMonths.length === 0 ? (
            <p className="card mt-4 p-4 text-callout text-fg-2">Depois de cada escala cumprida, ela ganha uma pedra aqui, como um memorial do que Deus fez por meio do seu serviço.</p>
          ) : (
            pastMonths.map(([m, list]) => {
              const [y, mm] = m.split('-').map(Number)
              return (
                <section key={m} className="mt-4">
                  <ol className="relative before:absolute before:bottom-6 before:left-[11px] before:top-3 before:w-0.5 before:bg-[var(--a-300)]">
                    {list.map((c) => (
                      <TimelineItem key={c.key} c={c} done />
                    ))}
                  </ol>
                  <Link href={`/app/gratidao/${m}`} className="card pebble-card-2 flex items-center gap-3 bg-[var(--celebrate-soft)] p-4">
                    <StonesMark size={40} className="shrink-0 text-[var(--a-400)]" />
                    <span className="flex-1 text-callout">
                      <strong className="block text-headline text-celebrate">
                        {capitalize(monthName(mm))}: {list.length} {list.length === 1 ? 'vez' : 'vezes'} servindo
                      </strong>
                      Ver o memorial de {monthName(mm)} de {y}
                    </span>
                    <ChevronRight size={22} className="shrink-0 text-accent" aria-hidden />
                  </Link>
                </section>
              )
            })
          )}
          {!showAllPast && pastByMonth.size > 2 && (
            <Link href={q({ antes: '1' })} className="btn btn-tinted mt-4 w-full">
              Mostrar meses anteriores
            </Link>
          )}
        </>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <Link href={q({ m: nextMonth(month, -1), d: undefined })} className="btn btn-tinted btn-sm">
              <ChevronLeft size={20} aria-hidden /> {capitalize(monthName(Number(nextMonth(month, -1).slice(5))))}
            </Link>
            <h2 className="order-first w-full text-center font-display text-title3 font-semibold">{monthLabel(month)}</h2>
            <Link href={q({ m: nextMonth(month, 1), d: undefined })} className="btn btn-tinted btn-sm">
              {capitalize(monthName(Number(nextMonth(month, 1).slice(5))))} <ChevronRight size={20} aria-hidden />
            </Link>
          </div>
          <div className="card mt-3 px-1 py-2">
            <div className="grid grid-cols-7 pb-1 text-center text-footnote font-bold text-fg-2" aria-hidden>
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-1">
              {days.slice(0, weeks * 7).map((d) => {
                const items = covers(d)
                const inM = d.startsWith(month)
                const isToday = d === t
                const isSel = d === selected
                const label = `${capitalize(weekdayName(parseLocalDate(d).getUTCDay()))}, ${parseLocalDate(d).getUTCDate()}${items.length ? `: ${[...new Set(items.map((i) => i.ministryName))].join(' e ')}` : ''}${isToday ? ' (hoje)' : ''}`
                return (
                  <Link
                    key={d}
                    href={q({ m: month, d })}
                    scroll={false}
                    aria-label={label}
                    aria-current={isSel ? 'date' : undefined}
                    className={clsx(
                      'mx-auto flex min-h-14 w-full flex-col items-center justify-start rounded-[14px] pt-1 text-callout font-semibold tabular',
                      !inM && 'text-fg-3 opacity-60',
                      isSel ? 'bg-accent text-on-accent' : isToday && 'ring-2 ring-accent',
                    )}
                  >
                    {parseLocalDate(d).getUTCDate()}
                    <span className="mt-0.5 flex max-w-full flex-wrap justify-center gap-0.5">
                      {[...new Map(items.map((i) => [i.ministryName, i])).values()].slice(0, 2).map((i) => (
                        <span key={i.ministryName} className="pebble grid size-5 place-items-center text-white" style={{ background: i.ministryColor }}>
                          <Icon name={i.ministryIcon} size={12} strokeWidth={2.75} />
                        </span>
                      ))}
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
          {legend.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-3 px-1" aria-label="Legenda">
              {legend.map((c) => (
                <MinistryBadge key={c.ministryName} name={c.ministryName} color={c.ministryColor} icon={c.ministryIcon} size="sm" />
              ))}
            </div>
          )}
          {selected && (
            <section>
              <h2 className="section-title">{longDate(selected)}</h2>
              {dayCards.length ? (
                <div className="space-y-3">
                  {dayCards.map((c) => (
                    <DutyCard key={c.key} d={c} />
                  ))}
                </div>
              ) : (
                <p className="card p-4 text-callout text-fg-2">Nenhuma escala sua neste dia.</p>
              )}
            </section>
          )}
        </>
      )}

      <a href={`/api/ics/${actor.person.icsToken}`} className="btn btn-tinted mt-6 w-full">
        <CalendarPlus size={20} aria-hidden /> Colocar no calendário do celular
      </a>

      <Section title="Escalas completas do mês" footer="A escala inteira de cada ministério, com todos os nomes.">
        {schedules.filter((s) => s.status === 'published').length === 0 && <Row title="Nenhuma escala publicada ainda" />}
        {schedules
          .filter((s) => s.status === 'published')
          .map((s) => {
            const m = mmap.get(s.ministryId)
            return (
              <Row
                key={s.id}
                href={`/app/escalas/${s.id}`}
                leading={
                  <IconTile color={m?.color ?? 'var(--accent)'}>
                    <Icon name={m?.icon ?? 'users'} size={18} />
                  </IconTile>
                }
                title={m?.name}
                subtitle={monthLabel(s.month)}
              />
            )
          })}
      </Section>
    </Page>
  )
}
