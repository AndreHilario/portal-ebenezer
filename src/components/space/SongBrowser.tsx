'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ChevronRight, Search } from 'lucide-react'

export type SongListItem = {
  id: string
  title: string
  number?: string
  artist?: string
  key?: string
  tags: string[]
  has: string[]
  last?: string
  next?: string
  times: number
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Lista do repertório com busca (título, número, artista) e filtro por etiqueta. */
export function SongBrowser({ songs, baseHref }: { songs: SongListItem[]; baseHref: string }) {
  const [q, setQ] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [order, setOrder] = useState<'az' | 'recent'>('az')
  const tags = useMemo(() => [...new Set(songs.flatMap((s) => s.tags))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [songs])

  const list = songs
    .filter((s) => (!tag || s.tags.includes(tag)) && (!q || norm([s.title, s.number, s.artist].filter(Boolean).join(' ')).includes(norm(q.trim()))))
    .sort((a, b) => (order === 'recent' ? (b.next ?? b.last ?? '').localeCompare(a.next ?? a.last ?? '') : 0))

  return (
    <div>
      <label className="label" htmlFor="song-search">
        Buscar música
      </label>
      <div className="relative">
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-2" aria-hidden />
        <input id="song-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Título, número do hino ou artista" className="field !pl-12" />
      </div>

      <div className="mt-3 flex flex-wrap gap-2" aria-label="Filtrar por etiqueta">
        <button type="button" className="chip" aria-pressed={tag === null} onClick={() => setTag(null)}>
          Todas
        </button>
        {tags.map((t) => (
          <button key={t} type="button" className="chip" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2" aria-label="Ordem">
        <button type="button" className="chip" aria-pressed={order === 'az'} onClick={() => setOrder('az')}>
          De A a Z
        </button>
        <button type="button" className="chip" aria-pressed={order === 'recent'} onClick={() => setOrder('recent')}>
          Mais recentes na escala
        </button>
      </div>

      <p className="mt-4 text-subhead text-fg-2" aria-live="polite">
        {list.length === 1 ? '1 música' : `${list.length} músicas`}
      </p>
      <ul className="card mt-2 overflow-hidden">
        {list.map((s) => (
          <li key={s.id} className="border-b border-line last:border-0">
            <Link href={`${baseHref}/musica/${s.id}`} className="flex min-h-14 items-center gap-3 px-4 py-3 active:bg-surface-2">
              <span className="pebble grid size-11 shrink-0 place-items-center bg-accent-soft text-callout font-bold text-on-accent-soft tabular" aria-hidden>
                {s.number ?? '♪'}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold">
                  {s.number && <span className="sr-only">Hino {s.number}, </span>}
                  {s.title}
                </span>
                <span className="block text-subhead text-fg-2">
                  {[s.key && `Tom ${s.key}`, s.next ? `Próxima: ${s.next}` : s.last ? `Última: ${s.last}` : 'Ainda não escalada', s.has.length ? s.has.join(' · ') : null]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <ChevronRight size={22} strokeWidth={2.5} className="shrink-0 text-accent" aria-hidden />
            </Link>
          </li>
        ))}
        {list.length === 0 && <li className="p-4 text-callout text-fg-2">Nenhuma música encontrada. Tente outra palavra.</li>}
      </ul>
    </div>
  )
}
