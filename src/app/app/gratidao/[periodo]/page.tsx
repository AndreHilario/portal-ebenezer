import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { getTenant, requireMember } from '@/server/context'
import { monthName } from '@/server/domain/dates'
import { memberDutyCards, servedSummary } from '@/server/views'
import { Page } from '@/components/ui/Page'
import { MottoVerse } from '@/components/ui/Motto'
import { MinistryBadge } from '@/components/DutyCard'
import { ShareButton } from './ShareButton'

export const metadata = { title: 'Até aqui' }

/** Pilha de pedras: uma por serviço cumprido (memorial, sem comparação com ninguém). */
function StonePile({ count }: { count: number }) {
  const n = Math.min(count, 30)
  const rows: number[] = []
  let left = n
  for (let w = 1; left > 0; w++) {
    rows.unshift(Math.min(w, left))
    left -= Math.min(w, left)
  }
  return (
    <div className="flex flex-col items-center gap-1" aria-hidden>
      {rows.reverse().map((w, i) => (
        <div key={i} className="flex gap-1">
          {Array.from({ length: w }, (_, j) => (
            <span
              key={j}
              className={`animate-settle block h-6 w-9 border-2 border-[var(--a-500)] bg-[var(--a-300)] ${['pebble-card-1', 'pebble-card-2', 'pebble-card-3'][(i + j) % 3]}`}
              style={{ animationDelay: `${(i * 3 + j) * 40}ms` }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export default async function GratitudePage({ params }: PageProps<'/app/gratidao/[periodo]'>) {
  const { periodo } = await params
  if (!/^\d{4}(-\d{2})?$/.test(periodo)) notFound()
  const actor = await requireMember()
  const tenant = await getTenant()
  const cards = await memberDutyCards(actor.person.id)
  const s = servedSummary(cards, periodo)
  const [y, m] = periodo.split('-').map(Number)
  const label = m ? `${monthName(m)} de ${y}` : String(y)
  const first = actor.person.name.replace(/^(Pr|Pb|Rev|Dc)\.\s*/, '').split(' ')[0]
  const times = `${s.count} ${s.count === 1 ? 'vez' : 'vezes'}`
  const sentence = s.count
    ? `${first}, até aqui o Senhor te ajudou a servir ${times} em ${label}.`
    : `${first}, em ${label} ainda não há serviços cumpridos. Cada escala vira uma pedra neste memorial.`

  return (
    <Page title={m ? `Memorial de ${monthName(m)}` : `Memorial de ${y}`} back={{ href: '/app/agenda', label: 'Minhas escalas' }}>
      <section className="card pebble-card-1 texture-stone mt-2 overflow-hidden bg-[var(--celebrate-soft)] px-5 py-8 text-center">
        {s.count > 0 && <StonePile count={s.count} />}
        <p className="mt-6 font-display text-title2 font-semibold text-celebrate">{sentence}</p>
        <MottoVerse motto={tenant.motto} variant="display" className="mt-5 [&_p]:text-fg [&_figcaption]:text-celebrate" />
      </section>

      {s.ministries.length > 0 && (
        <>
          <h2 className="section-title">Onde você serviu</h2>
          <div className="card flex flex-wrap gap-4 p-4">
            {s.ministries.map((x) => (
              <MinistryBadge key={x.name} name={x.name} color={x.color} icon={x.icon} />
            ))}
          </div>
        </>
      )}

      <p className="mt-6 text-center text-callout text-fg-2">Obrigado por servir. Isto não é competição: é memória do que Deus fez por meio de você.</p>

      <div className="mt-6 grid gap-2">
        {s.count > 0 && <ShareButton text={`${sentence}${tenant.motto.enabled ? `\n\n“${tenant.motto.text}” (${tenant.motto.referenceShort})` : ''}`} />}
        <Link href="/app/agenda" className="btn btn-tinted">
          <ChevronLeft size={20} aria-hidden /> Voltar para Minhas escalas
        </Link>
      </div>
    </Page>
  )
}
