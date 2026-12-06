import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { getTenant, requireCan } from '@/server/context'
import { can } from '@/server/domain/permissions'
import { monthLabel } from '@/server/domain/dates'
import { whatsappText } from '@/server/domain/schedule'
import { db } from '@/server/services/base'
import { getSchedule } from '@/server/services/schedules'
import { Page } from '@/components/ui/Page'
import { ScheduleEditor, type Candidate } from './ScheduleEditor'

export default async function ScheduleEditPage({ params }: PageProps<'/admin/escalas/[id]'>) {
  const { id } = await params
  const actor = await requireCan('admin.access')
  const tenant = await getTenant()
  const s = await getSchedule(id)
  if (!s || !can(actor, 'schedule.edit', { ministryId: s.ministryId })) notFound()

  const [ministry, people, links, monthSchedules, ministries, cats] = await Promise.all([
    db().get(tenant.id, 'ministries', s.ministryId),
    db().list(tenant.id, 'people', (p) => p.status === 'active'),
    db().list(tenant.id, 'links', (l) => l.ministryId === s.ministryId),
    db().list(tenant.id, 'schedules', (x) => x.month === s.month),
    db().list(tenant.id, 'ministries'),
    db().list(tenant.id, 'categories', (c) => c.ministryId === s.ministryId),
  ])
  const usedCats = new Set(s.rows.map((r) => r.categoryId).filter(Boolean))
  const categories = cats.filter((c) => usedCats.has(c.id)).map((c) => ({ id: c.id, name: c.name }))
  if (!ministry) notFound()
  const pmap = new Map(people.map((p) => [p.id, p]))

  const candidates: Candidate[] = people
    .map((p) => {
      const mine = links.filter((l) => l.personId === p.id)
      return {
        id: p.id,
        name: p.name,
        functionIds: [...new Set(mine.flatMap((l) => l.functionIds))],
        categoryIds: mine.map((l) => l.categoryId).filter(Boolean) as string[],
        inMinistry: mine.length > 0,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  // ocupação nas OUTRAS escalas do mês (pessoa|data|período → funções); as desta escala
  // são recalculadas no cliente a cada mudança
  const others = monthSchedules.filter((x) => x.id !== s.id)
  const mmap = new Map(ministries.map((m) => [m.id, m]))
  const busy: Record<string, string[]> = {}
  for (const o of others) {
    for (const cell of o.cells) {
      if (!cell.personId) continue
      const row = o.rows.find((r) => r.id === cell.rowId)
      const col = o.columns.find((c) => c.id === cell.columnId)
      if (!row || !col || (row.period !== 'morning' && row.period !== 'night')) continue
      const k = `${cell.personId}|${col.date}|${row.period}`
      ;(busy[k] ??= []).push(`${mmap.get(o.ministryId)?.name}: ${row.label}`)
    }
  }
  const h = await headers()
  const origin = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`

  return (
    <Page title={ministry.name} subtitle={monthLabel(s.month)} back={{ href: '/admin/escalas', label: 'Escalas' }} wide>
      <ScheduleEditor
        schedule={s}
        ministryName={ministry.name}
        candidates={candidates}
        busyElsewhere={busy}
        canPublish={can(actor, 'schedule.publish', { ministryId: s.ministryId })}
        whatsapp={whatsappText(s, ministry, pmap, `${origin}/app`, tenant.motto)}
        categories={categories}
      />
    </Page>
  )
}
