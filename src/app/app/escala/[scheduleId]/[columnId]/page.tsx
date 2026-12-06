import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CalendarPlus, Headphones, Music2, Table2 } from 'lucide-react'
import { getTenant, requireMember, today } from '@/server/context'
import { hourLabel, longDate, rangeLabel, relativeDay } from '@/server/domain/dates'
import { PERIOD_LABEL, cellLabel, cellsAt, compactRoles, dutyKey } from '@/server/domain/schedule'
import { db } from '@/server/services/base'
import { getSchedule } from '@/server/services/schedules'
import { myFavorites, myReminderKeys } from '@/server/services/member'
import { Page } from '@/components/ui/Page'
import { Avatar, Section } from '@/components/ui/List'
import { MinistryBadge } from '@/components/DutyCard'
import { DutyActions } from './DutyActions'

export default async function DutyDetail({ params }: PageProps<'/app/escala/[scheduleId]/[columnId]'>) {
  const { scheduleId, columnId } = await params
  const actor = await requireMember()
  const tenant = await getTenant()
  const s = await getSchedule(scheduleId)
  const col = s?.columns.find((c) => c.id === columnId)
  if (!s || !col) notFound()

  const [ministry, people, favs, rems] = await Promise.all([
    db().get(tenant.id, 'ministries', s.ministryId),
    db().list(tenant.id, 'people'),
    myFavorites(),
    myReminderKeys(),
  ])
  const pmap = new Map(people.map((p) => [p.id, p]))
  const key = dutyKey(s.id, col.id)
  const me = actor.person.id
  const myRows = s.rows.filter((r) => cellsAt(s, r.id, col.id).some((c) => c.personId === me))
  const team = s.rows.filter((r) => r.kind === 'person')
  const songs = s.rows.filter((r) => r.kind === 'text')
  const t = today(tenant)
  const title = col.endDate ? `Semana de ${rangeLabel(col.date, col.endDate)}` : longDate(col.date)
  const periods = new Set(myRows.map((r) => r.period))
  const whenParts = [
    periods.has('morning') ? `às ${hourLabel(tenant.settings.periodTimes.morning)}` : null,
    periods.has('night') ? `às ${hourLabel(tenant.settings.periodTimes.night)}` : null,
  ].filter(Boolean) as string[]

  // líderes do ministério (para contato)
  const roles = await db().list(tenant.id, 'roles', (r) => r.role === 'ministry_leader' && r.ministryId === s.ministryId)
  const leaders = roles.map((r) => pmap.get(r.personId)).filter(Boolean)

  return (
    <Page
      title={title}
      subtitle={<MinistryBadge name={ministry?.name ?? ''} color={ministry?.color ?? 'var(--accent)'} icon={ministry?.icon ?? 'users'} />}
      back={{ href: '/app', label: 'Início' }}
    >
      <p className="text-headline font-bold">
        {[...whenParts, relativeDay(col.date, t)].join(' · ')}
      </p>
      {col.note && <p className="tag mt-2">{col.note}</p>}

      {myRows.length > 0 && (
        <div className="card pebble-card-2 mt-4 border-2 !border-[var(--a-300)] p-4">
          <p className="eyebrow text-fg-2">Sua função</p>
          <p className="font-display text-title2 font-semibold">{compactRoles(myRows.map((r) => r.label)).join(', ')}</p>
          <p className="mt-1 text-callout text-fg-2">
            {[...new Set(myRows.map((r) => r.period))]
              .map((p) => (p === 'morning' ? `Manhã, às ${hourLabel(tenant.settings.periodTimes.morning)}` : p === 'night' ? `Noite, às ${hourLabel(tenant.settings.periodTimes.night)}` : PERIOD_LABEL[p]))
              .join(' · ')}
          </p>
        </div>
      )}

      <DutyActions
        dutyKey={key}
        favorite={favs.has(key)}
        reminder={!rems.has(key)}
        shareText={`${ministry?.name}: ${title}${myRows.length ? ` · ${compactRoles(myRows.map((r) => r.label)).join(', ')}` : ''}`}
      />

      <Section title="Quem serve com você">
        {team.map((r) => {
          const names = cellsAt(s, r.id, col.id)
          if (!names.length) return null
          return (
            <div key={r.id} className="flex items-center gap-3 px-4 py-2.5">
              <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: r.color ?? ministry?.color }} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-subhead text-fg-2">{r.label}</p>
                <p className="text-body font-semibold">
                  {names.map((c, i) => (
                    <span key={i} className={c.personId === me ? 'font-semibold text-accent' : undefined}>
                      {i > 0 && ', '}
                      {cellLabel(c, pmap)}
                      {c.text && r.kind === 'person' && <span className="text-fg-3"> (convidado)</span>}
                    </span>
                  ))}
                </p>
              </div>
              <div className="flex -space-x-2">
                {names.filter((c) => c.personId).slice(0, 3).map((c, i) => (
                  <Avatar key={i} name={cellLabel(c, pmap)} size={36} />
                ))}
              </div>
            </div>
          )
        })}
      </Section>

      {songs.some((r) => cellsAt(s, r.id, col.id).length) && (
        <Section title="Repertório">
          {songs.map((r) => {
            const items = cellsAt(s, r.id, col.id)
            if (!items.length) return null
            return (
              <div key={r.id} className="px-4 py-2.5">
                <p className="text-footnote text-fg-2">{r.label}</p>
                <ul className="mt-0.5 space-y-0.5">
                  {items.map((c, i) => (
                    <li key={i} className="flex items-center gap-2 text-body">
                      <Music2 size={15} className="shrink-0 text-accent" aria-hidden /> {c.text}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
          {ministry?.space?.enabled && ministry.space.repertoire && (
            <div className="px-4 pb-4 pt-2">
              <Link href={`/app/ministerio/${ministry.slug}?d=${col.id}`} className="btn btn-filled w-full">
                <Headphones size={20} aria-hidden /> Ouvir, tom e cifras
              </Link>
            </div>
          )}
        </Section>
      )}

      {leaders.length > 0 && (
        <Section title="Liderança">
          {leaders.map((l) => (
            <div key={l!.id} className="flex items-center gap-3 px-4 py-2.5">
              <Avatar name={l!.name} />
              <span className="flex-1 text-body">{l!.name}</span>
              {l!.phone && (
                <a className="btn btn-tinted btn-sm" href={`https://wa.me/55${l!.phone.replace(/\D/g, '').replace(/^55/, '')}`} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              )}
            </div>
          ))}
        </Section>
      )}

      {s.notes && (
        <Section title="Observações">
          <p className="whitespace-pre-line px-4 py-3 text-body">{s.notes}</p>
        </Section>
      )}

      <div className="mt-6 grid gap-2">
        <Link href={`/app/escalas/${s.id}`} className="btn btn-tinted">
          <Table2 size={20} aria-hidden /> Ver a escala completa do mês
        </Link>
        <a href={`/api/ics/${actor.person.icsToken}`} className="btn btn-tinted">
          <CalendarPlus size={20} aria-hidden /> Colocar no calendário do celular
        </a>
      </div>
    </Page>
  )
}
