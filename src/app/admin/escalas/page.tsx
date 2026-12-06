import { currentMonth, getTenant, requireCan } from '@/server/context'
import { can } from '@/server/domain/permissions'
import { monthLabel, nextMonth } from '@/server/domain/dates'
import { db } from '@/server/services/base'
import { listEditableSchedules } from '@/server/services/schedules'
import { Page } from '@/components/ui/Page'
import { IconTile, Row, Section } from '@/components/ui/List'
import { Icon } from '@/components/ui/Icon'
import { NewScheduleForm } from './NewScheduleForm'

export const metadata = { title: 'Escalas' }

export default async function SchedulesAdmin() {
  const actor = await requireCan('admin.access')
  const tenant = await getTenant()
  const [schedules, ministries] = await Promise.all([listEditableSchedules(), db().list(tenant.id, 'ministries')])
  const editable = ministries.filter((m) => can(actor, 'schedule.edit', { ministryId: m.id })).sort((a, b) => a.sort - b.sort)
  const mmap = new Map(ministries.map((m) => [m.id, m]))
  const months = [...new Set(schedules.map((s) => s.month))]
  const cm = currentMonth(tenant)

  return (
    <Page title="Escalas">
      <section id="nova">
        <h2 className="section-title !mt-0">Nova escala</h2>
        <NewScheduleForm
          ministries={editable.map((m) => ({ id: m.id, name: m.name }))}
          defaultMonth={nextMonth(cm)}
          previous={schedules.map((s) => ({ id: s.id, ministryId: s.ministryId, month: s.month, label: `${mmap.get(s.ministryId)?.name} · ${monthLabel(s.month)}` }))}
        />
      </section>

      {months.map((m) => (
        <Section key={m} title={monthLabel(m)}>
          {schedules
            .filter((s) => s.month === m)
            .map((s) => {
              const min = mmap.get(s.ministryId)
              return (
                <Row
                  key={s.id}
                  href={`/admin/escalas/${s.id}`}
                  leading={<IconTile color={min?.color ?? 'gray'}><Icon name={min?.icon ?? 'users'} size={17} /></IconTile>}
                  title={min?.name}
                  subtitle={`${s.coverage.filled}/${s.coverage.total} vagas preenchidas`}
                  trailing={<span className={s.status === 'published' ? 'text-success' : 'text-warning'}>{s.status === 'published' ? 'Publicada' : 'Rascunho'}</span>}
                />
              )
            })}
        </Section>
      ))}
    </Page>
  )
}
