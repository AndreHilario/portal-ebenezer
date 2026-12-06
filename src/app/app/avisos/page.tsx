import { BellRing, Check, Megaphone, Pin } from 'lucide-react'
import { getTenant, requireMember, today } from '@/server/context'
import { daysBetween, longDate } from '@/server/domain/dates'
import { db } from '@/server/services/base'
import { listAnnouncements } from '@/server/services/content'
import { myNotifications } from '@/server/services/member'
import { memberDutyCards } from '@/server/views'
import { Page } from '@/components/ui/Page'
import { EmptyState, Row, Section } from '@/components/ui/List'
import { markAllReadAction } from '../actions'

export const metadata = { title: 'Avisos' }

const fmt = (iso: string, tz: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: tz }).format(new Date(iso)).replace(':00', 'h')

/** Aba "Avisos": o que é para mim (notificações e lembretes) + avisos da igreja e dos meus ministérios. */
export default async function MemberAnnouncements() {
  const actor = await requireMember()
  const tenant = await getTenant()
  const t = today(tenant)
  const links = await db().list(tenant.id, 'links', (l) => l.personId === actor.person.id)
  const [list, notes, cards, ministries] = await Promise.all([
    listAnnouncements({ forMinistries: links.map((l) => l.ministryId), today: t }),
    myNotifications(),
    memberDutyCards(actor.person.id, { upcomingOnly: true }),
    db().list(tenant.id, 'ministries'),
  ])
  const mmap = new Map(ministries.map((m) => [m.id, m]))
  const soon = cards.filter((c) => c.reminder && actor.person.reminders.dayBefore && daysBetween(t, c.date) >= 0 && daysBetween(t, c.date) <= 1)
  const unread = notes.filter((n) => !n.readAt).length

  return (
    <Page title="Avisos">
      {soon.length > 0 && (
        <Section title="Lembretes">
          {soon.map((c) => (
            <Row key={c.key} href={c.href} leading={<BellRing size={22} className="text-celebrate" aria-hidden />} title={`${c.relative}: ${c.ministryName}`} subtitle={`${c.roles.join(', ')} · ${longDate(c.date)}`} />
          ))}
        </Section>
      )}

      <h2 className="section-title">Para você</h2>
      {notes.length === 0 ? (
        <p className="card p-4 text-callout text-fg-2">Quando uma escala com o seu nome for publicada, avisamos aqui.</p>
      ) : (
        <>
          <div className="inset-group">
            {notes.map((n) => (
              <Row
                key={n.id}
                href={n.href}
                leading={n.readAt ? <Check size={20} className="text-fg-3" aria-hidden /> : <span className="tag !px-2">Novo</span>}
                title={n.title}
                subtitle={
                  <>
                    <span className="line-clamp-3">{n.body}</span>
                    <span className="block text-footnote text-fg-3">{fmt(n.createdAt, tenant.timezone)}</span>
                  </>
                }
              />
            ))}
          </div>
          {unread > 0 && (
            <form action={markAllReadAction} className="mt-3">
              <button className="btn btn-tinted w-full" type="submit">
                <Check size={20} aria-hidden /> Marcar todos como lidos
              </button>
            </form>
          )}
        </>
      )}

      <h2 className="section-title">Avisos da igreja</h2>
      {list.length === 0 ? (
        <EmptyState icon={<Megaphone size={28} />} title="Nenhum aviso agora">
          Os avisos da igreja e dos seus ministérios aparecem aqui.
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {list.map((a) => (
            <article key={a.id} className="card p-4">
              <p className="flex items-center gap-1.5 text-subhead font-bold text-accent">
                {a.pinned && <Pin size={16} aria-hidden />}
                {a.pinned && <span className="sr-only">Fixado:</span>}
                {a.audience.type === 'all' ? 'Toda a igreja' : mmap.get(a.audience.ministryId)?.name}
              </p>
              <h3 className="mt-1 font-display text-title3 font-semibold">{a.title}</h3>
              <p className="mt-1 whitespace-pre-line text-body">{a.body}</p>
            </article>
          ))}
        </div>
      )}
    </Page>
  )
}
