import { container } from '@/server/container'
import { addDays } from '@/server/domain/dates'
import { dutiesOf } from '@/server/domain/schedule'

/** Feed de calendário pessoal (.ics) por token secreto. Atualiza sozinho no Google/Apple Calendar. */
export async function GET(_req: Request, ctx: RouteContext<'/api/ics/[token]'>) {
  const { token } = await ctx.params
  const { db } = container()
  const person = await db.findPersonByToken('ics', token)
  if (!person || person.status !== 'active') return new Response('Not found', { status: 404 })
  const tenant = await db.tenants.byId(person.tenantId)
  if (!tenant) return new Response('Not found', { status: 404 })
  const [schedules, ministries] = await Promise.all([
    db.list(tenant.id, 'schedules', (s) => s.status === 'published'),
    db.list(tenant.id, 'ministries'),
  ])
  const duties = dutiesOf(person.id, schedules, new Map(ministries.map((m) => [m.id, m])))
  const { morning, night } = tenant.settings.periodTimes
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const esc = (s: string) => s.replace(/[\\,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n')
  const ymd = (d: string) => d.replace(/-/g, '')

  const events = duties.flatMap((d) => {
    const periods = new Set(d.roles.map((r) => r.period))
    const summary = `${d.ministryName}: ${d.roles.map((r) => r.label).join(', ')}`
    const base = [`UID:${d.key}@${tenant.slug}`, `DTSTAMP:${stamp}`, `SUMMARY:${esc(summary)}`, `DESCRIPTION:${esc(d.note ?? '')}`]
    const timed = (time: string, tag: string) => {
      const [h, m] = time.split(':')
      const endH = String(Math.min(23, Number(h) + 2)).padStart(2, '0')
      return [
        'BEGIN:VEVENT',
        ...base.map((l) => (l.startsWith('UID:') ? `UID:${d.key}-${tag}@${tenant.slug}` : l)),
        `DTSTART;TZID=${tenant.timezone}:${ymd(d.date)}T${h}${m}00`,
        `DTEND;TZID=${tenant.timezone}:${ymd(d.date)}T${endH}${m}00`,
        'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${esc(summary)}`, 'END:VALARM',
        'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${esc(summary)}`, 'END:VALARM',
        'END:VEVENT',
      ]
    }
    if (periods.has('morning') || periods.has('night')) {
      return [...(periods.has('morning') ? timed(morning, 'm') : []), ...(periods.has('night') ? timed(night, 'n') : [])]
    }
    // dia inteiro (ou semana inteira, para plantões)
    return [
      'BEGIN:VEVENT', ...base,
      `DTSTART;VALUE=DATE:${ymd(d.date)}`,
      `DTEND;VALUE=DATE:${ymd(addDays(d.endDate ?? d.date, 1))}`,
      'END:VEVENT',
    ]
  })

  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//portal-ebenezer//${tenant.slug}//PT-BR`, 'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${esc(`Escalas · ${tenant.shortName}`)}`, `X-WR-TIMEZONE:${tenant.timezone}`,
    ...events, 'END:VCALENDAR',
  ].join('\r\n')

  return new Response(body, {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="escalas.ics"', 'Cache-Control': 'no-store' },
  })
}
