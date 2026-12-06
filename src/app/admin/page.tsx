import Link from 'next/link'
import { AlertTriangle, CalendarPlus, Inbox, Megaphone, UserPlus } from 'lucide-react'
import { currentMonth, getTenant, requireCan } from '@/server/context'
import { actorName, can } from '@/server/domain/permissions'
import { monthLabel, nextMonth, shortMonth } from '@/server/domain/dates'
import { db } from '@/server/services/base'
import { conflictsForMonth, listEditableSchedules } from '@/server/services/schedules'
import { Page } from '@/components/ui/Page'
import { IconTile, Row, Section } from '@/components/ui/List'
import { Icon } from '@/components/ui/Icon'

export const metadata = { title: 'Painel' }

export default async function AdminHome() {
  const actor = await requireCan('admin.access')
  const tenant = await getTenant()
  const month = currentMonth(tenant)
  const [schedules, ministries, people, conflicts, contacts] = await Promise.all([
    listEditableSchedules(),
    db().list(tenant.id, 'ministries'),
    db().list(tenant.id, 'people'),
    conflictsForMonth(month),
    can(actor, 'contact.read') ? db().list(tenant.id, 'contactRequests', (c) => c.status === 'new') : Promise.resolve([]),
  ])
  const mmap = new Map(ministries.map((m) => [m.id, m]))
  const pmap = new Map(people.map((p) => [p.id, p]))
  const current = schedules.filter((s) => s.month === month || s.month === nextMonth(month))
  const withoutLogin = people.filter((p) => !p.passwordHash && p.status === 'active').length

  return (
    <Page title="Painel" subtitle={`Olá, ${actorName(actor).split(' ')[0]} · ${tenant.shortName}`}>
      <div className="grid grid-cols-2 gap-2.5">
        <Link href="/admin/escalas#nova" className="card flex flex-col gap-2 p-4 active:scale-[0.98]">
          <CalendarPlus className="text-accent" size={24} aria-hidden />
          <span className="text-headline font-semibold">Nova escala</span>
        </Link>
        <Link href="/admin/pessoas/nova" className="card flex flex-col gap-2 p-4 active:scale-[0.98]">
          <UserPlus className="text-accent" size={24} aria-hidden />
          <span className="text-headline font-semibold">Cadastrar pessoa</span>
        </Link>
        <Link href="/admin/avisos" className="card flex flex-col gap-2 p-4 active:scale-[0.98]">
          <Megaphone className="text-accent" size={24} aria-hidden />
          <span className="text-headline font-semibold">Enviar aviso</span>
        </Link>
        <div className="card flex flex-col gap-1 p-4">
          <span className="text-title2 font-bold tabular">{people.length}</span>
          <span className="text-subhead text-fg-2">pessoas · {withoutLogin} sem acesso ao app</span>
        </div>
      </div>

      <Section title={`Escalas · ${monthLabel(month)} e próximo`}>
        {current.length === 0 && <Row title="Nenhuma escala criada para este período" href="/admin/escalas" />}
        {current.map((s) => {
          const m = mmap.get(s.ministryId)
          const pct = s.coverage.total ? Math.round((s.coverage.filled / s.coverage.total) * 100) : 0
          return (
            <Row
              key={s.id}
              href={`/admin/escalas/${s.id}`}
              leading={<IconTile color={m?.color ?? 'gray'}><Icon name={m?.icon ?? 'users'} size={17} /></IconTile>}
              title={m?.name}
              subtitle={
                <span className="flex items-center gap-2">
                  <span className="shrink-0">{shortMonth(s.month)}</span>
                  <span className="h-1.5 w-10 shrink-0 overflow-hidden rounded-full bg-surface-2">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="tabular pr-3">{pct}%</span>
                </span>
              }
              trailing={
                <span className={s.status === 'published' ? 'text-success' : 'text-warning'}>
                  {s.status === 'published' ? 'Publicada' : 'Rascunho'}
                </span>
              }
            />
          )
        })}
      </Section>

      {conflicts.length > 0 && (
        <Section title="Atenção: mesma pessoa em mais de uma função" footer="É só um aviso: às vezes é intencional (ex.: canta e toca guitarra).">
          {conflicts.slice(0, 8).map((c, i) => (
            <Row
              key={i}
              leading={<AlertTriangle size={18} className="text-warning" aria-hidden />}
              title={`${pmap.get(c.personId)?.name} · ${c.date.split('-').reverse().slice(0, 2).join('/')} (${c.period === 'morning' ? 'manhã' : 'noite'})`}
              subtitle={c.labels.join(' + ')}
            />
          ))}
        </Section>
      )}

      {contacts.length > 0 && (
        <Section title="Contatos e pedidos de oração">
          <Row href="/admin/contatos" leading={<Inbox size={20} className="text-accent" aria-hidden />} title={`${contacts.length} nova(s) mensagem(ns)`} />
        </Section>
      )}
    </Page>
  )
}
