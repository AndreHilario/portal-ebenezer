import Link from 'next/link'
import { Bell, ChevronRight, Megaphone, Shield } from 'lucide-react'
import { getTenant, requireMember, today } from '@/server/context'
import { can } from '@/server/domain/permissions'
import { daysBetween, parseLocalDate, weekdayName, capitalize } from '@/server/domain/dates'
import { listAnnouncements } from '@/server/services/content'
import { unreadCount } from '@/server/services/member'
import { memberDutyCards, servedSummary, type MemberDuty } from '@/server/views'
import { Page } from '@/components/ui/Page'
import { EmptyState, Section, Row } from '@/components/ui/List'
import { DutyCard, NextDutyCard } from '@/components/DutyCard'
import { db, now } from '@/server/services/base'
import { StonesMark } from '@/components/ui/Motto'
import { Icon } from '@/components/ui/Icon'
import { mySpaces } from '@/server/services/spaces'

export const metadata = { title: 'Início' }

/** "Domingo é dia de servir: Louvor, Violão 🙌" (tom pastoral, neutro em gênero). */
function pastoralLine(d: MemberDuty, t: string): string {
  const n = daysBetween(t, d.date)
  const when = d.relative === 'Hoje' || d.relative === 'Esta semana' ? (d.relative === 'Hoje' ? 'Hoje' : 'Esta semana') : n === 1 ? 'Amanhã' : n < 7 ? capitalize(weekdayName(parseLocalDate(d.date).getUTCDay())) : null
  const what = `${d.ministryName}, ${d.roles.join(', ')}`
  return when ? `${when} é dia de servir: ${what} 🙌` : `Sua próxima escala: ${d.dateLabel}, ${what}.`
}

export default async function MemberHome() {
  const actor = await requireMember()
  const tenant = await getTenant()
  const t = today(tenant)
  const [all, unread, links, spaces] = await Promise.all([
    memberDutyCards(actor.person.id),
    unreadCount(),
    db().list(tenant.id, 'links', (l) => l.personId === actor.person.id),
    mySpaces(),
  ])
  const upcoming = all.filter((c) => !c.past)
  const avisos = await listAnnouncements({ forMinistries: links.map((l) => l.ministryId), today: t })
  const [next, ...rest] = upcoming
  const first = actor.person.name.replace(/^(Pr|Pb|Rev|Dc)\.\s*/, '').split(' ')[0]
  const hour = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: tenant.timezone }).format(now()))
  const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  const year = t.slice(0, 4)
  const served = servedSummary(all, year)

  return (
    <Page
      title={`${greet}, ${first}!`}
      hideTitle
      compactTitle="Início"
      actions={
        <Link href="/app/avisos" className="relative grid min-h-12 min-w-12 place-items-center rounded-full bg-accent-soft text-on-accent-soft">
          <Bell size={22} strokeWidth={2.25} aria-hidden />
          <span className="sr-only">Avisos e notificações{unread ? `, ${unread} novos` : ''}</span>
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 min-w-6 rounded-full bg-[var(--t-700)] px-1 text-center text-caption2 font-bold leading-6 text-white" aria-hidden>
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Link>
      }
    >
      <p className="mt-5 font-display text-large-title font-semibold" aria-hidden>
        {greet}, {first}!
      </p>
      <p className="mt-1 text-headline text-fg-2">{next ? pastoralLine(next, t) : 'Que bom ter você aqui.'}</p>

      {can(actor, 'admin.access') && (
        <Link href="/admin" className="card mt-4 flex items-center gap-3 px-4 py-3">
          <Shield size={22} className="shrink-0 text-accent" aria-hidden />
          <span className="flex-1 text-callout">Você é líder: monte e publique escalas no painel.</span>
          <span className="flex items-center font-bold text-accent">
            Painel <ChevronRight size={20} aria-hidden />
          </span>
        </Link>
      )}

      <h2 className="section-title">Sua próxima escala</h2>
      {next ? (
        <NextDutyCard d={next} />
      ) : (
        <EmptyState icon={<StonesMark size={36} />} title="Nenhuma escala marcada por enquanto">
          Quando o líder do seu ministério publicar uma escala com o seu nome, ela aparece aqui 🙂
        </EmptyState>
      )}

      {spaces.map((m) => (
        <Link
          key={m.id}
          href={`/app/ministerio/${m.slug}`}
          className="card mt-3 flex min-h-16 items-center gap-3 p-4 active:bg-surface-2"
        >
          <span className="pebble grid size-12 shrink-0 place-items-center text-white" style={{ background: m.color }} aria-hidden>
            <Icon name={m.icon} size={22} strokeWidth={2.5} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-headline font-bold">Espaço do {m.name}</span>
            <span className="block text-subhead text-fg-2">
              {m.space?.repertoire ? 'Repertório do domingo, músicas e cifras' : 'Materiais do ministério'}
            </span>
          </span>
          <ChevronRight size={22} strokeWidth={2.5} className="shrink-0 text-accent" aria-hidden />
        </Link>
      ))}

      {rest.length > 0 && (
        <>
          <h2 className="section-title">Depois disso</h2>
          <div className="space-y-3">
            {rest.slice(0, 3).map((c) => (
              <DutyCard key={c.key} d={c} compact />
            ))}
          </div>
          <Link href="/app/agenda" className="btn btn-tinted mt-3 w-full">
            Ver todas as minhas escalas <ChevronRight size={20} aria-hidden />
          </Link>
        </>
      )}

      {avisos.length > 0 && (
        <Section title="Avisos" className="mt-2">
          {avisos.slice(0, 3).map((a) => (
            <Row key={a.id} href="/app/avisos" leading={<Megaphone size={22} className="text-accent" aria-hidden />} title={a.title} subtitle={<span className="line-clamp-2">{a.body}</span>} />
          ))}
        </Section>
      )}

      <Link href={`/app/gratidao/${year}`} className="card pebble-card-3 mt-6 flex items-center gap-4 bg-[var(--celebrate-soft)] p-4">
        <StonesMark size={52} className="shrink-0 text-[var(--a-400)]" />
        <span className="flex-1">
          <span className="block font-display text-title3 font-semibold text-celebrate">{tenant.motto.enabled ? tenant.motto.text : `Seu memorial de ${year}`}</span>
          <span className="block text-callout">
            {served.count > 0
              ? `Você serviu ${served.count} ${served.count === 1 ? 'vez' : 'vezes'} em ${year}.`
              : `Cada serviço cumprido vira uma pedra no seu memorial de ${year}.`}
          </span>
        </span>
        <ChevronRight size={22} className="shrink-0 text-accent" aria-hidden />
      </Link>
    </Page>
  )
}
