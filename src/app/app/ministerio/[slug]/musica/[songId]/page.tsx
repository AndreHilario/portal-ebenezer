import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink, FileText, FolderOpen, Headphones, Music, PlayCircle, Search } from 'lucide-react'
import { getTenant, today } from '@/server/context'
import { longDate, relativeDay } from '@/server/domain/dates'
import { capoOptions, driveFileId, searchLinks, songHistory, spotifyEmbed, youtubeId } from '@/server/domain/music'
import { getSpace } from '@/server/services/spaces'
import { Page } from '@/components/ui/Page'
import { LazyEmbed } from '@/components/space/LazyEmbed'
import { Metronome } from '@/components/space/Metronome'
import { ChordChart } from '@/components/space/ChordChart'
import { SuggestButton } from '@/components/space/SuggestSong'

export default async function SongPage({ params }: PageProps<'/app/ministerio/[slug]/musica/[songId]'>) {
  const { slug, songId } = await params
  const [tenant, space] = await Promise.all([getTenant(), getSpace(slug)])
  const song = space?.songs.find((s) => s.id === songId)
  if (!space || !song) notFound()
  const t = today(tenant)
  const base = `/app/ministerio/${slug}`

  const yt = youtubeId(song.links.youtube)
  const sp = spotifyEmbed(song.links.spotify)
  const audioDrive = driveFileId(song.links.audio)
  const cifraDrive = driveFileId(song.links.cifra)
  const search = searchLinks(song)
  const capo = song.key ? capoOptions(song.key) : []
  const dates = songHistory(space.schedules, space.songs).get(song.id) ?? []
  const upcoming = dates.filter((d) => d.date >= t)
  const past = dates.filter((d) => d.date < t).reverse()
  const folder = space.ministry.space?.resources.find((r) => r.kind === 'drive-folder')
  const hasAudio = !!(yt || sp || song.links.audio)

  return (
    <Page
      title={song.title}
      subtitle={[song.number && `Hino ${song.number}`, song.artist].filter(Boolean).join(' · ') || undefined}
      back={{ href: `${base}/repertorio`, label: 'Repertório' }}
    >
      {song.tags.length > 0 && (
        <p className="flex flex-wrap gap-2">
          {song.tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </p>
      )}

      <section aria-labelledby="ouvir" className="card mt-4 space-y-3 p-4">
        <h2 id="ouvir" className="flex items-center gap-2 font-display text-title3 font-semibold">
          <Headphones size={24} className="text-accent" aria-hidden /> Ouvir
        </h2>
        {yt && <LazyEmbed src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`} title={`Vídeo de ${song.title}`} label="Tocar o vídeo aqui" icon={<PlayCircle size={22} aria-hidden />} ratio={16 / 9} variant="filled" />}
        {sp && <LazyEmbed src={sp} title={`Spotify: ${song.title}`} label="Ouvir no Spotify aqui" icon={<Music size={20} aria-hidden />} height={152} />}
        {audioDrive ? (
          <LazyEmbed src={`https://drive.google.com/file/d/${audioDrive}/preview`} title={`Áudio de ensaio: ${song.title}`} label="Áudio de ensaio (Drive)" icon={<Headphones size={20} aria-hidden />} height={120} />
        ) : (
          song.links.audio && <audio controls preload="none" src={song.links.audio} className="w-full" aria-label={`Áudio de ensaio de ${song.title}`} />
        )}
        {!hasAudio && <p className="text-callout text-fg-2">Esta música ainda não tem link cadastrado. Você pode buscar:</p>}
        <div className="grid grid-cols-2 gap-2">
          {!yt && (
            <a href={search.youtube} target="_blank" rel="noopener noreferrer" className="btn btn-tinted btn-sm">
              <Search size={18} aria-hidden /> YouTube
            </a>
          )}
          {!sp && (
            <a href={search.spotify} target="_blank" rel="noopener noreferrer" className="btn btn-tinted btn-sm">
              <Search size={18} aria-hidden /> Spotify
            </a>
          )}
        </div>
      </section>

      <section aria-labelledby="tom" className="card mt-4 p-4">
        <h2 id="tom" className="font-display text-title3 font-semibold">
          Tom
        </h2>
        {song.key ? (
          <>
            <p className="mt-1 text-body">
              Tom da igreja: <strong className="font-display text-title2">{song.key}</strong>
            </p>
            {capo.length > 0 && (
              <ul className="mt-2 space-y-1 text-callout">
                {capo.map((c) => (
                  <li key={c.shape}>
                    🎸 {c.capo === 0 ? `Sem capotraste, acordes de ${c.shape}` : `Capotraste na ${c.capo}ª casa, formas de ${c.shape}`}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="mt-1 text-callout text-fg-2">Tom ainda não cadastrado. Confira na cifra ou com o líder.</p>
        )}
      </section>

      {song.chords && (
        <section aria-labelledby="cifra-app" className="card mt-4 p-4">
          <h2 id="cifra-app" className="mb-3 font-display text-title3 font-semibold">
            Cifra {song.key ? 'no tom da igreja' : ''}
          </h2>
          <ChordChart chords={song.chords} chordsKey={song.chordsKey} churchKey={song.key} />
        </section>
      )}

      <section aria-labelledby="cifra" className="card mt-4 space-y-2 p-4">
        <h2 id="cifra" className="font-display text-title3 font-semibold">
          {song.chords ? 'Outros arquivos' : 'Cifra e letra'}
        </h2>
        {cifraDrive && (
          <LazyEmbed src={`https://drive.google.com/file/d/${cifraDrive}/preview`} title={`Cifra de ${song.title}`} label="Ver a cifra aqui" icon={<FileText size={20} aria-hidden />} height={560} variant="filled" />
        )}
        {song.links.cifra && (
          <a href={song.links.cifra} target="_blank" rel="noopener noreferrer" className={cifraDrive ? 'btn btn-plain w-full' : 'btn btn-filled w-full'}>
            <ExternalLink size={20} aria-hidden /> Abrir a cifra
          </a>
        )}
        {song.links.letra && (
          <a href={song.links.letra} target="_blank" rel="noopener noreferrer" className="btn btn-tinted w-full">
            <FileText size={20} aria-hidden /> Abrir a letra
          </a>
        )}
        {!song.links.cifra && (
          <>
            {folder && (
              <a href={folder.url} target="_blank" rel="noopener noreferrer" className="btn btn-filled w-full">
                <FolderOpen size={20} aria-hidden /> Procurar na pasta de cifras
              </a>
            )}
            <a href={search.cifra} target="_blank" rel="noopener noreferrer" className="btn btn-tinted w-full">
              <Search size={18} aria-hidden /> Buscar no Cifra Club
            </a>
          </>
        )}
      </section>

      {song.bpm && (
        <section aria-labelledby="metronomo" className="card mt-4 p-4">
          <h2 id="metronomo" className="mb-3 font-display text-title3 font-semibold">
            Metrônomo
          </h2>
          <Metronome initialBpm={song.bpm} />
        </section>
      )}

      <div className="mt-4">
        <SuggestButton
          slug={slug}
          songs={[]}
          preset={{ id: song.id, title: song.title }}
          dates={space.schedules
            .flatMap((s) => s.columns)
            .filter((c) => c.date >= t)
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(0, 6)
            .map((c) => ({ date: c.date, label: longDate(c.date) }))}
        />
      </div>

      {song.notes && (
        <section className="card mt-4 p-4">
          <h2 className="font-display text-title3 font-semibold">Observações</h2>
          <p className="mt-1 whitespace-pre-line text-body">{song.notes}</p>
        </section>
      )}

      <section aria-labelledby="escala" className="mt-6">
        <h2 id="escala" className="section-title">
          Na escala
        </h2>
        {dates.length === 0 ? (
          <p className="card p-4 text-callout text-fg-2">Ainda não aparece em nenhuma escala publicada.</p>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {[...upcoming, ...past.slice(0, 4)].map((d) => (
              <li key={d.column.id}>
                <Link href={`${base}?d=${d.column.id}`} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 active:bg-surface-2">
                  <span className="text-body font-semibold">{longDate(d.date)}</span>
                  <span className="text-subhead text-fg-2">{relativeDay(d.date, t)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  )
}
