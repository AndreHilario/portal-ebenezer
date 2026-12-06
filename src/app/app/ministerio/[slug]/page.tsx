import Link from 'next/link'
import { notFound } from 'next/navigation'
import clsx from 'clsx'
import { Check, ChevronRight, ExternalLink, FolderOpen, ListMusic, MonitorPlay, Music2, PlayCircle, Search } from 'lucide-react'
import { getTenant, requireMember, today } from '@/server/context'
import { hourLabel, longDate, relativeDay } from '@/server/domain/dates'
import { capoOptions, driveFolderId, searchLinks, setlistFor, spaceDates, youtubeId, youtubeQueue, type SetlistItem } from '@/server/domain/music'
import { cellsAt, columnTitle, compactRoles } from '@/server/domain/schedule'
import type { Period } from '@/server/domain/types'
import { db } from '@/server/services/base'
import { getSpace, listSuggestions, type SuggestionView } from '@/server/services/spaces'
import { SuggestButton } from '@/components/space/SuggestSong'
import { reviewSuggestionAction } from '../actions'
import { Page } from '@/components/ui/Page'
import { Section } from '@/components/ui/List'
import { MinistryBadge } from '@/components/DutyCard'
import { LazyEmbed } from '@/components/space/LazyEmbed'

export const metadata = { title: 'Espaço do ministério' }

const GROUP_LABEL: Partial<Record<Period, string>> = { morning: 'Manhã', night: 'Noite' }

export default async function SpacePage({ params, searchParams }: PageProps<'/app/ministerio/[slug]'>) {
  const { slug } = await params
  const sp = await searchParams
  const actor = await requireMember()
  const [tenant, space] = await Promise.all([getTenant(), getSpace(slug)])
  if (!space) notFound()
  const { ministry, songs, schedules } = space
  const t = today(tenant)
  const base = `/app/ministerio/${ministry.slug}`

  const { dates, selected } = spaceDates(schedules, t, typeof sp.d === 'string' ? sp.d : undefined)

  const groups = selected && ministry.space?.repertoire ? setlistFor(selected.s, selected.col.id, songs) : []
  const allSongs = groups.flatMap((g) => g.items.map((i) => i.song)).filter((s, i, a) => s && a.indexOf(s) === i) as NonNullable<SetlistItem['song']>[]
  const queue = youtubeQueue(allSongs)
  const playable = allSongs.filter((s) => youtubeId(s.links.youtube)).length
  const totalItems = groups.reduce((n, g) => n + g.items.length, 0)

  // banda do dia (você em destaque)
  const people = selected ? await db().list(tenant.id, 'people') : []
  const pmap = new Map(people.map((p) => [p.id, p]))
  const team = selected
    ? selected.s.rows
        .filter((r) => r.kind === 'person')
        .map((r) => ({ row: r, cells: cellsAt(selected.s, r.id, selected.col.id) }))
        .filter((x) => x.cells.length)
    : []
  const mine = team.filter((x) => x.cells.some((c) => c.personId === actor.person.id)).map((x) => x.row.label)
  // compacta: "Baixo · manhã" e "Baixo · noite" com as mesmas pessoas viram "Baixo" (uma linha só)
  const nameOf = (c: (typeof team)[number]['cells'][number]) =>
    c.personId === actor.person.id ? 'você' : c.personId ? (pmap.get(c.personId)?.name ?? '') : (c.text ?? '')
  const lineup: { label: string; names: string[] }[] = []
  for (const { row, cells } of team) {
    const [baseLabel, suffix] = row.label.split(' · ')
    const names = cells.map(nameOf)
    const same = lineup.find((l) => l.label.split(' · ')[0] === baseLabel && l.names.join() === names.join())
    if (same && suffix) same.label = baseLabel
    else lineup.push({ label: row.label, names })
  }

  const drive = ministry.space?.resources ?? []
  const suggestions = ministry.space?.repertoire ? await listSuggestions(ministry.id) : null
  const upcomingDates = dates.filter((d) => d.col.date >= t).map((d) => ({ date: d.col.date, label: longDate(d.col.date) }))

  return (
    <Page
      title={`Espaço do ${ministry.name}`}
      subtitle={<MinistryBadge name={ministry.name} color={ministry.color} icon={ministry.icon} />}
      back={{ href: '/app', label: 'Início' }}
    >
      {dates.length > 0 && (
        <nav aria-label="Escolher o culto" className="flex flex-wrap gap-2">
          {dates.map((d) => (
            <Link
              key={d.col.id}
              href={`${base}?d=${d.col.id}`}
              scroll={false}
              aria-current={d === selected ? 'date' : undefined}
              className={clsx('chip tabular', d === selected && '!border-accent !bg-accent !text-on-accent')}
            >
              {columnTitle(d.col)}
              {d.col.note && <span className="font-normal"> · {d.col.note}</span>}
            </Link>
          ))}
        </nav>
      )}

      {selected ? (
        <section aria-labelledby="culto" className="card pebble-card-1 mt-4 border-2 !border-[var(--a-300)] p-3 min-[360px]:p-4">
          <p className="eyebrow text-fg-2">{relativeDay(selected.col.date, t)}</p>
          <h2 id="culto" className="font-display text-title2 font-semibold">
            {longDate(selected.col.date)}
          </h2>
          {mine.length > 0 && (
            <p className="mt-1 text-callout">
              <span className="text-fg-2">Você toca: </span>
              <strong>{compactRoles(mine).join(', ')}</strong>
            </p>
          )}

          {ministry.space?.repertoire &&
            (totalItems === 0 ? (
              <p className="mt-3 text-callout text-fg-2">O repertório deste dia ainda não foi definido na escala.</p>
            ) : (
              <>
                {groups.map((g) => (
                  <div key={g.period} className="mt-4">
                    <h3 className="text-headline font-bold">
                      {GROUP_LABEL[g.period] ?? 'Repertório'}
                      {g.period === 'morning' && <span className="font-normal text-fg-2"> · às {hourLabel(tenant.settings.periodTimes.morning)}</span>}
                      {g.period === 'night' && <span className="font-normal text-fg-2"> · às {hourLabel(tenant.settings.periodTimes.night)}</span>}
                    </h3>
                    <ol className="mt-2 space-y-2">
                      {g.items.map((it, i) => (
                        <SetlistRow key={`${it.rowId}-${i}`} item={it} n={i + 1} base={base} />
                      ))}
                    </ol>
                  </div>
                ))}
                <Link href={`${base}/palco?d=${selected.col.id}`} className="btn btn-tinted mt-4 w-full">
                  <MonitorPlay size={22} aria-hidden /> Modo palco
                </Link>
                <div className="mt-2">
                  {queue ? (
                    <LazyEmbed
                      src={queue}
                      title="Repertório em sequência"
                      label={playable === allSongs.length ? 'Ouvir o repertório em sequência' : `Ouvir em sequência (${playable} de ${allSongs.length} com vídeo)`}
                      icon={<PlayCircle size={22} aria-hidden />}
                      ratio={16 / 9}
                      variant="filled"
                    />
                  ) : (
                    <p className="rounded-[var(--radius-sm)] bg-surface-2 p-3 text-subhead text-fg-2">
                      Quando as músicas tiverem link do YouTube cadastrado, aparece aqui o botão para ouvir todas em sequência. Por enquanto, toque numa música para buscar.
                    </p>
                  )}
                </div>
              </>
            ))}
        </section>
      ) : (
        <p className="card mt-4 p-4 text-callout text-fg-2">Ainda não há escala publicada.</p>
      )}

      {team.length > 0 && (
        <Section title="Quem serve neste dia" footer="Quando a pessoa é a mesma de manhã e à noite, aparece uma vez só.">
          <dl className="grid grid-cols-[minmax(6.5rem,max-content)_1fr] gap-x-3 gap-y-1.5 px-4 py-3">
            {lineup.map((l) => (
              <div key={l.label} className="contents">
                <dt className="text-subhead text-fg-2">{l.label}</dt>
                <dd className="text-callout">
                  {l.names.map((n, i) => (
                    <span key={i}>
                      {i > 0 && ', '}
                      {n === 'você' ? <strong className="text-accent">você</strong> : n}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {drive.length > 0 && (
        <section aria-labelledby="materiais" className="mt-6">
          <h2 id="materiais" className="section-title">
            Cifras e materiais
          </h2>
          <div className="space-y-3">
            {drive.map((r) => {
              const folder = r.kind === 'drive-folder' ? driveFolderId(r.url) : undefined
              return (
                <div key={r.id} className="card space-y-2 p-4">
                  <p className="flex items-center gap-2 text-headline font-bold">
                    <FolderOpen size={22} className="text-accent" aria-hidden /> {r.label}
                  </p>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="btn btn-filled w-full">
                    <ExternalLink size={20} aria-hidden /> Abrir no Google Drive
                  </a>
                  {folder && (
                    <LazyEmbed
                      src={`https://drive.google.com/embeddedfolderview?id=${folder}#list`}
                      title={`Pasta ${r.label}`}
                      label="Ver a lista de arquivos aqui"
                      icon={<ListMusic size={20} aria-hidden />}
                      height={420}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {suggestions && (
        <section id="sugestoes" aria-labelledby="sugestoes-h" className="mt-6 scroll-mt-24">
          <h2 id="sugestoes-h" className="section-title">
            {suggestions.review ? 'Sugestões da equipe' : 'Sugestões de música'}
          </h2>
          <SuggestButton slug={ministry.slug} songs={songs.map((s) => ({ id: s.id, title: s.title, number: s.number }))} dates={upcomingDates} />
          <SuggestionList items={suggestions.items} review={suggestions.review} base={base} slug={ministry.slug} />
        </section>
      )}

      {ministry.space?.repertoire && (
        <Link href={`${base}/repertorio`} className="card mt-6 flex min-h-16 items-center gap-3 p-4 active:bg-surface-2">
          <span className="pebble grid size-11 shrink-0 place-items-center bg-accent-soft text-on-accent-soft" aria-hidden>
            <Music2 size={22} />
          </span>
          <span className="flex-1">
            <span className="block text-headline font-bold">Repertório completo</span>
            <span className="block text-subhead text-fg-2">{songs.length} músicas · ouvir, tom, cifra e metrônomo</span>
          </span>
          <ChevronRight size={22} className="shrink-0 text-accent" aria-hidden />
        </Link>
      )}
    </Page>
  )
}

function SetlistRow({ item, n, base }: { item: SetlistItem; n: number; base: string }) {
  const s = item.song
  const capo = s?.key ? capoOptions(s.key, 1)[0] : undefined
  const detail = [item.rowLabel.split(' · ')[0], s?.key && `Tom ${s.key}${capo && capo.capo > 0 ? ` (capo ${capo.capo}, forma ${capo.shape})` : ''}`]
    .filter(Boolean)
    .join(' · ')
  const body = (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-subhead font-bold tabular" aria-hidden>
        {n}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold">{item.text}</span>
        <span className="block text-subhead text-fg-2">{detail}</span>
      </span>
    </>
  )
  if (s)
    return (
      <li>
        <Link href={`${base}/musica/${s.id}`} className="flex min-h-14 items-center gap-2.5 rounded-[var(--radius-sm)] border border-line bg-surface px-2.5 py-2 active:bg-surface-2">
          {body}
          <ChevronRight size={22} strokeWidth={2.5} className="shrink-0 text-accent" aria-hidden />
        </Link>
      </li>
    )
  // fora do catálogo: ainda dá para ouvir pela busca
  return (
    <li className="flex min-h-14 flex-wrap items-center gap-2.5 rounded-[var(--radius-sm)] border border-dashed border-line px-2.5 py-2">
      {body}
      <a href={searchLinks({ title: item.text }).youtube} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1 text-subhead font-bold text-accent">
        <Search size={18} aria-hidden /> Buscar
      </a>
    </li>
  )
}

const STATUS: Record<SuggestionView['status'], string> = {
  new: 'Enviada ao líder',
  accepted: 'Vai entrar no repertório 🙌',
  declined: 'O líder viu; fica para outra vez',
}

function SuggestionList({ items, review, base, slug }: { items: SuggestionView[]; review: boolean; base: string; slug: string }) {
  const pending = items.filter((s) => s.status === 'new')
  const shown = review ? [...pending, ...items.filter((s) => s.status !== 'new').slice(0, 3)] : items.slice(0, 5)
  if (!shown.length)
    return <p className="mt-2 text-subhead text-fg-2">{review ? 'Nenhuma sugestão por enquanto.' : 'Lembrou de uma música que combina com o culto? Sugira aqui.'}</p>
  return (
    <ul className="mt-3 space-y-2">
      {shown.map((s) => (
        <li key={s.id} className="card p-4">
          <p className="text-headline font-bold">
            {s.songId ? (
              <Link href={`${base}/musica/${s.songId}`} className="underline decoration-2 underline-offset-4">
                {s.title}
              </Link>
            ) : (
              s.title
            )}
          </p>
          <p className="text-subhead text-fg-2">
            {[review ? (s.mine ? 'Você' : s.personName) : null, s.forDate ? `para ${longDate(s.forDate).toLowerCase()}` : 'qualquer domingo'].filter(Boolean).join(' · ')}
          </p>
          {s.note && <p className="mt-1 text-callout">“{s.note}”</p>}
          {s.link && (
            <a href={s.link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-12 items-center gap-1.5 text-callout font-bold text-accent">
              <ExternalLink size={18} aria-hidden /> Ouvir o link sugerido
            </a>
          )}
          {review && s.status === 'new' ? (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <form action={reviewSuggestionAction.bind(null, s.id, 'accepted', slug)}>
                <button type="submit" className="btn btn-filled btn-sm w-full">
                  <Check size={18} aria-hidden /> Vou usar
                </button>
              </form>
              <form action={reviewSuggestionAction.bind(null, s.id, 'declined', slug)}>
                <button type="submit" className="btn btn-tinted btn-sm w-full">
                  Agora não
                </button>
              </form>
            </div>
          ) : (
            <p className="tag mt-2">{STATUS[s.status]}</p>
          )}
        </li>
      ))}
    </ul>
  )
}
