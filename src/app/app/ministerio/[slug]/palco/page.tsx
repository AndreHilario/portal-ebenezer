import { notFound } from 'next/navigation'
import { getTenant, today } from '@/server/context'
import { longDate } from '@/server/domain/dates'
import { setlistFor, spaceDates } from '@/server/domain/music'
import { getSpace } from '@/server/services/spaces'
import { Page } from '@/components/ui/Page'
import { Stage, type StageItem } from '@/components/space/Stage'

export const metadata = { title: 'Modo palco' }

const GROUP: Record<string, string> = { morning: 'Manhã', night: 'Noite' }

export default async function StagePage({ params, searchParams }: PageProps<'/app/ministerio/[slug]/palco'>) {
  const { slug } = await params
  const sp = await searchParams
  const [tenant, space] = await Promise.all([getTenant(), getSpace(slug)])
  if (!space?.ministry.space?.repertoire) notFound()
  const { selected } = spaceDates(space.schedules, today(tenant), typeof sp.d === 'string' ? sp.d : undefined)
  if (!selected) notFound()

  const items: StageItem[] = setlistFor(selected.s, selected.col.id, space.songs).flatMap((g) =>
    g.items.map((it, n) => ({
      key: `${g.period}-${n}-${it.text}`,
      title: it.song?.title ?? it.text,
      subtitle: it.song?.number ? `Hino ${it.song.number}` : it.rowLabel.split(' · ')[0],
      group: GROUP[g.period] ?? 'Repertório',
      songKey: it.song?.key,
      chords: it.song?.chords,
      chordsKey: it.song?.chordsKey,
    })),
  )

  return (
    <Page title="Modo palco" subtitle={longDate(selected.col.date)} back={{ href: `/app/ministerio/${slug}?d=${selected.col.id}`, label: `Espaço do ${space.ministry.name}` }}>
      <Stage items={items} dateLabel={longDate(selected.col.date)} />
    </Page>
  )
}
