import Image from 'next/image'
import Link from 'next/link'
import clsx from 'clsx'
import { CalendarHeart, ChevronRight, Megaphone, MessageCircle, Navigation, UserRound } from 'lucide-react'
import { getTenant, today } from '@/server/context'
import { addDays, capitalize, hourLabel, longDate, parseLocalDate, relativeDay, weekdayName } from '@/server/domain/dates'
import type { ServiceTime } from '@/server/domain/types'
import { listAnnouncements } from '@/server/services/content'
import { now } from '@/server/services/base'
import { Section, Row } from '@/components/ui/List'
import { Page } from '@/components/ui/Page'
import { SocialLinks } from '@/components/SocialLinks'
import { ThemeToggle } from '@/components/ThemeToggle'
import { FacadePhoto, Landmarks } from '@/components/public/Visit'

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

const whatsappHref = (raw: string) => {
  const wa = raw.replace(/\D/g, '')
  return wa ? `https://wa.me/${wa.length <= 11 ? '55' + wa : wa}` : ''
}

export default async function HomePage() {
  const tenant = await getTenant()
  const s = tenant.settings
  const t = today(tenant)
  const avisos = await listAnnouncements({ publicOnly: true, today: t })
  const hhmm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tenant.timezone }).format(now())
  const next = nextServiceDay(s.serviceTimes, t, hhmm)
  const nextWd = next ? parseLocalDate(next.day).getUTCDay() : -1
  const byDay = [...new Set(s.serviceTimes.map((x) => x.weekday))]
    .sort()
    .map((wd) => ({ wd, list: s.serviceTimes.filter((x) => x.weekday === wd).sort((a, b) => a.time.localeCompare(b.time)) }))
  const wa = whatsappHref(s.whatsapp)
  const arrival = s.arrival

  return (
    <Page
      title="Que bom ter você aqui!"
      hideTitle
      actions={<ThemeToggle />}
      // ao rolar, a barra fica enxuta: claro/escuro continua no menu da conta
      compactTitle="Início"
      compactActions={null}
    >
      {/* ---------- vitrine: a fachada e o convite ---------- */}
      {arrival && <FacadePhoto arrival={arrival} priority />}

      <section aria-labelledby="convite" className={clsx('relative z-10 card pebble-card-2 p-4 shadow-[var(--shadow-md)] min-[380px]:p-5', arrival ? '-mt-10 min-[380px]:mx-2' : 'mt-2')}>
        <p className="eyebrow text-celebrate">Venha nos visitar</p>
        {/* o h1 (leitor de tela) já diz este texto; aqui ele é só a versão visual */}
        <p id="convite" className="display-hero mt-1" aria-hidden>
          Que bom ter <em>você</em> aqui!
        </p>
        <p className="lede mt-3 text-fg-2">{s.about}</p>

        {next && (
          <div className="mt-5 flex items-start gap-3 rounded-[var(--radius-md)] bg-celebrate-soft p-3 min-[380px]:p-4">
            <CalendarHeart size={28} className="mt-1 hidden shrink-0 text-celebrate min-[380px]:block" aria-hidden />
            <div>
              <p className="text-subhead font-bold text-celebrate">Próximo culto · {relativeDay(next.day, t).toLowerCase()}</p>
              <p className="font-display text-title2 font-semibold">{longDate(next.day)}</p>
              <ul className="mt-1">
                {next.list.map((x) => (
                  <li key={x.label + x.time} className="text-body">
                    <strong className="tabular">às {hourLabel(x.time)}</strong> · {x.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-2">
          <Link href="/contato" className="btn btn-filled">
            <Navigation size={20} aria-hidden /> Como chegar
          </Link>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-tinted">
              <MessageCircle size={20} aria-hidden /> Avisar que vou (WhatsApp)
            </a>
          )}
        </div>
      </section>

      {/* ---------- como reconhecer a igreja ---------- */}
      {arrival && arrival.landmarks.length > 0 && (
        <section aria-labelledby="reconhecer" className="mt-8">
          <h2 id="reconhecer" className="section-title !mt-0">
            Chegando, procure por
          </h2>
          <div className="card p-4">
            <Landmarks items={arrival.landmarks} />
            <Link href="/contato" className="mt-4 flex min-h-12 items-center justify-between gap-2 border-t border-line pt-3 text-callout font-bold text-accent">
              Ver o mapa e o endereço <ChevronRight size={20} aria-hidden />
            </Link>
          </div>
        </section>
      )}

      {/* ---------- horários ---------- */}
      <h2 className="section-title">Nossos horários</h2>
      <ul className="space-y-2">
        {byDay.map(({ wd, list }) => (
          <li key={wd} className={clsx('card flex flex-wrap items-center gap-x-4 gap-y-2 p-4', wd === nextWd && 'border-2 !border-[var(--a-300)]')}>
            <p className="min-w-28 font-display text-title2 font-semibold">
              {capitalize(weekdayName(wd))}
              {wd === nextWd && <span className="tag ml-2 align-middle font-sans text-footnote">próximo</span>}
            </p>
            <ul className="flex flex-wrap gap-2">
              {list.map((x) => (
                <li key={x.time} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-4 text-callout">
                  <strong className="tabular">{hourLabel(x.time)}</strong> {x.label}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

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

      <Link href="/entrar" className="card mt-6 flex min-h-16 items-center gap-3 p-4 active:bg-surface-2">
        <span className="pebble grid size-11 shrink-0 place-items-center bg-accent-soft text-on-accent-soft" aria-hidden>
          <UserRound size={22} />
        </span>
        <span className="flex-1">
          <span className="block text-headline font-bold">Já faz parte da igreja?</span>
          <span className="block text-subhead text-fg-2">Entre na área do membro para ver suas escalas</span>
        </span>
        <ChevronRight size={22} className="shrink-0 text-accent" aria-hidden />
      </Link>
    </Page>
  )
}
