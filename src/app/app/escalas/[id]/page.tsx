import { notFound } from 'next/navigation'
import { getTenant, requireMember } from '@/server/context'
import { monthLabel } from '@/server/domain/dates'
import { db } from '@/server/services/base'
import { getSchedule } from '@/server/services/schedules'
import { Page } from '@/components/ui/Page'
import { ScheduleTable } from '@/components/ScheduleTable'

export default async function FullSchedule({ params }: PageProps<'/app/escalas/[id]'>) {
  const { id } = await params
  const actor = await requireMember()
  const tenant = await getTenant()
  const s = await getSchedule(id)
  if (!s || s.status !== 'published') notFound()
  const [ministry, people] = await Promise.all([db().get(tenant.id, 'ministries', s.ministryId), db().list(tenant.id, 'people')])

  return (
    <Page title={ministry?.name ?? 'Escala'} subtitle={monthLabel(s.month)} back={{ href: '/app/agenda', label: 'Agenda' }} wide>
      <p className="mb-3 text-footnote text-fg-2">Seu nome aparece destacado. Arraste a tabela para os lados.</p>
      <ScheduleTable schedule={s} people={new Map(people.map((p) => [p.id, p]))} highlight={actor.person.id} />
      {s.notes && <p className="card mt-4 whitespace-pre-line p-4 text-body">{s.notes}</p>}
    </Page>
  )
}
