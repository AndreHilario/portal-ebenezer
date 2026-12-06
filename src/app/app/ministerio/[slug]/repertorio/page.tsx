import { notFound } from 'next/navigation'
import { getTenant, today } from '@/server/context'
import { shortDate } from '@/server/domain/dates'
import { songHistory, youtubeId } from '@/server/domain/music'
import { getSpace } from '@/server/services/spaces'
import { Page } from '@/components/ui/Page'
import { SongBrowser, type SongListItem } from '@/components/space/SongBrowser'

export const metadata = { title: 'Repertório' }

export default async function RepertoirePage({ params }: PageProps<'/app/ministerio/[slug]/repertorio'>) {
  const { slug } = await params
  const [tenant, space] = await Promise.all([getTenant(), getSpace(slug)])
  if (!space?.ministry.space?.repertoire) notFound()
  const t = today(tenant)
  const history = songHistory(space.schedules, space.songs)

  const items: SongListItem[] = space.songs.map((s) => {
    const dates = history.get(s.id) ?? []
    const past = dates.filter((d) => d.date < t)
    const next = dates.find((d) => d.date >= t)
    return {
      id: s.id,
      title: s.title,
      number: s.number,
      artist: s.artist,
      key: s.key,
      tags: s.tags,
      has: [youtubeId(s.links.youtube) || s.links.spotify || s.links.audio ? 'Áudio' : null, s.links.cifra ? 'Cifra' : null].filter(Boolean) as string[],
      last: past.at(-1) && shortDate(past.at(-1)!.date),
      next: next && shortDate(next.date),
      times: dates.length,
    }
  })

  return (
    <Page title="Repertório" subtitle={`${space.ministry.name} · ${items.length} músicas`} back={{ href: `/app/ministerio/${slug}`, label: `Espaço do ${space.ministry.name}` }}>
      <SongBrowser songs={items} baseHref={`/app/ministerio/${slug}`} />
    </Page>
  )
}
