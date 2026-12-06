import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight, Clock, MapPin, Megaphone, UserRound } from 'lucide-react'
import { getTenant, today } from '@/server/context'
import { addDays, capitalize, hourLabel, longDate, parseLocalDate, relativeDay, weekdayName } from '@/server/domain/dates'
import type { ServiceTime } from '@/server/domain/types'
import { listAnnouncements } from '@/server/services/content'
import { now } from '@/server/services/base'
import { Section, Row } from '@/components/ui/List'
import { Page } from '@/components/ui/Page'
import { SocialLinks } from '@/components/SocialLinks'
import { ThemeToggle } from '@/components/ThemeToggle'

/** Próximo dia com culto (a partir de agora, no fuso da igreja) e os horários desse dia. */
function nextServiceDay(times: ServiceTime[], todayStr: string, nowHHMM: string) {
  for (let i = 0; i < 8; i++) {
    const day = addDays(todayStr, i)
    const wd = parseLocalDate(day).getUTCDay()
    const list = times.filter((t) => t.weekday === wd && (i > 0 || t.time >= nowHHMM)).sort((a, b) => a.time.localeCompare(b.time))
    if (list.length) return { day, list }
  }
  return null
}

export default async function HomePage() {
  const tenant = await getTenant()
  const s = tenant.settings
  const t = today(tenant)
  const avisos = await listAnnouncements({ publicOnly: true, today: t })
  const hhmm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tenant.timezone }).format(now())
  const next = nextServiceDay(s.serviceTimes, t, hhmm)
  const byDay = [...new Set(s.serviceTimes.map((x) => x.weekday))].sort().map((wd) => ({ wd, list: s.serviceTimes.filter((x) => x.weekday === wd).sort((a, b) => a.time.localeCompare(b.time)) }))

  return (
    <Page title="Seja bem-vindo!" header="full" actions={<ThemeToggle />}>
      <p className="text-body">{s.about}</p>

      {next && (
        <section className="card pebble-card-1 mt-5 border-2 !border-[var(--a-300)] p-5" aria-labelledby="proximo-culto">
          <p id="proximo-culto" className="eyebrow text-celebrate">
            Próximo culto · {relativeDay(next.day, t)}
          </p>
          <p className="mt-1 font-display text-title1 font-semibold">{longDate(next.day)}</p>
          <ul className="mt-2 space-y-1">
            {next.list.map((x) => (
              <li key={x.label + x.time} className="text-headline">
                <strong className="tabular">às {hourLabel(x.time)}</strong> · {x.label}
              </li>
            ))}
          </ul>
          <Link href="/contato" className="btn btn-filled mt-4 w-full">
            <MapPin size={20} aria-hidden /> Como chegar
          </Link>
        </section>
      )}

      <h2 className="section-title">Nossos horários</h2>
      <div className="inset-group">
        {byDay.map(({ wd, list }) => (
          <div key={wd} className="flex items-start gap-3 px-4 py-3">
            <Clock size={22} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <div>
              <p className="text-body font-bold">{capitalize(weekdayName(wd))}</p>
              {list.map((x) => (
                <p key={x.time} className="text-callout">
                  <span className="tabular font-semibold">às {hourLabel(x.time)}</span> · {x.label}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      {avisos.length > 0 && (
        <Section title="Avisos">
          {avisos.map((a) => (
            <Row key={a.id} leading={<Megaphone size={22} className="text-accent" aria-hidden />} title={a.title} subtitle={a.body} />
          ))}
        </Section>
      )}

      {tenant.theme.bannerUrl && (
        <section>
          <h2 className="section-title">Assista e ouça</h2>
          <a
            href={s.socials.spotify || s.socials.youtube || s.socials.instagram || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="card block overflow-hidden"
          >
            <Image src={tenant.theme.bannerUrl} alt="Ouça as nossas pregações e estudos" width={1360} height={764} className="h-auto w-full" />
            <span className="flex items-center justify-between px-4 py-3 text-callout font-bold text-accent">
              Ouvir pregações e estudos <ChevronRight size={20} aria-hidden />
            </span>
          </a>
        </section>
      )}

      <SocialLinks socials={s.socials} />

      <Link href="/entrar" className="btn btn-tinted mt-6 w-full">
        <UserRound size={20} aria-hidden /> Área do membro
      </Link>
    </Page>
  )
}
