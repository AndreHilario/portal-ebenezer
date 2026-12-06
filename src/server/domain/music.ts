/**
 * Regras puras do Espaço do Louvor: casar o texto da escala com o catálogo, montar o setlist
 * do culto, histórico de uso, sugestão de capotraste e leitura de links (YouTube/Spotify/Drive).
 */
import type { Column, LocalDate, Period, Schedule, Song } from './types'
import { cellsAt } from './schedule'

/* ------------------------------------------------------------------ texto */
export function normalizeTitle(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^\s*\d+\s*[-–.]\s*/, '') // "239 - Nasce Jesus" → "nasce jesus"
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Número do hinário no começo do texto ("239 - Nasce Jesus" → "239"). */
export function hymnNumber(s: string): string | undefined {
  return s.match(/^\s*(\d{1,4})\s*[-–.]/)?.[1]
}

/** Acha a música do catálogo para um texto da escala: número do hinário, título ou apelido. */
export function matchSong(text: string, songs: Song[]): Song | undefined {
  const n = hymnNumber(text)
  if (n) {
    const byNumber = songs.find((s) => s.number === n)
    if (byNumber) return byNumber
  }
  const t = normalizeTitle(text)
  if (!t) return undefined
  const names = (s: Song) => [s.title, ...(s.aliases ?? [])].map(normalizeTitle)
  return (
    songs.find((s) => names(s).includes(t)) ??
    // "Tudo o que sou (Em tuas mãos)" ↔ "Tudo o que sou": um contém o outro, com folga mínima
    songs.find((s) => names(s).some((x) => x.length >= 6 && t.length >= 6 && (x.includes(t) || t.includes(x))))
  )
}

/* ---------------------------------------------------------------- setlist */
export type SetlistItem = { rowId: string; rowLabel: string; period: Period; text: string; song?: Song }
export type SetlistGroup = { period: Period; items: SetlistItem[] }

/** Músicas de uma data, na ordem das linhas da escala, agrupadas por período (EBD/manhã, culto/noite). */
export function setlistFor(s: Schedule, columnId: string, songs: Song[]): SetlistGroup[] {
  const groups = new Map<Period, SetlistItem[]>()
  for (const row of s.rows) {
    if (row.kind !== 'text') continue
    for (const c of cellsAt(s, row.id, columnId)) {
      if (!c.text?.trim()) continue
      const list = groups.get(row.period) ?? []
      list.push({ rowId: row.id, rowLabel: row.label, period: row.period, text: c.text.trim(), song: matchSong(c.text, songs) })
      groups.set(row.period, list)
    }
  }
  return [...groups].map(([period, items]) => ({ period, items }))
}

/** Datas (publicadas) em que cada música aparece, em ordem. */
export function songHistory(schedules: Schedule[], songs: Song[]): Map<string, { date: LocalDate; scheduleId: string; column: Column }[]> {
  const out = new Map<string, { date: LocalDate; scheduleId: string; column: Column }[]>()
  for (const s of schedules) {
    if (s.status !== 'published') continue
    for (const col of s.columns) {
      const seen = new Set<string>()
      for (const g of setlistFor(s, col.id, songs))
        for (const it of g.items) {
          if (!it.song || seen.has(it.song.id)) continue
          seen.add(it.song.id)
          const list = out.get(it.song.id) ?? []
          list.push({ date: col.date, scheduleId: s.id, column: col })
          out.set(it.song.id, list)
        }
    }
  }
  for (const list of out.values()) list.sort((a, b) => a.date.localeCompare(b.date))
  return out
}

/* ------------------------------------------------------------ tom e capo */
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLATS: Record<string, string> = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#', Cb: 'B', Fb: 'E' }

export function parseKey(key: string): { root: number; minor: boolean } | null {
  const m = key.trim().match(/^([A-G])([#b]?)(m?)$/)
  if (!m) return null
  const name = m[1] + m[2]
  const root = NOTES.indexOf(FLATS[name] ?? name)
  return root < 0 ? null : { root, minor: m[3] === 'm' }
}

/** Formas abertas mais fáceis no violão. */
const SHAPES = { major: ['G', 'C', 'D', 'A', 'E'], minor: ['Em', 'Am', 'Dm'] }

/**
 * Sugestões de capotraste para tocar no tom pedido com acordes abertos.
 * Ex.: Bb → capo 1 com forma de A, capo 3 com forma de G. Sem capo quando o tom já é aberto.
 */
export function capoOptions(key: string, max = 2): { capo: number; shape: string }[] {
  const k = parseKey(key)
  if (!k) return []
  const shapes = k.minor ? SHAPES.minor : SHAPES.major
  return shapes
    .map((shape) => ({ shape, capo: (k.root - parseKey(shape)!.root + 12) % 12 }))
    .filter((o) => o.capo <= 7)
    .sort((a, b) => a.capo - b.capo || shapes.indexOf(a.shape) - shapes.indexOf(b.shape))
    .slice(0, max)
}

/* ----------------------------------------------------------------- links */
export function youtubeId(url?: string): string | undefined {
  if (!url) return undefined
  const m = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)
  return m?.[1]
}

/** URL de embed do Spotify (faixa, álbum, playlist ou episódio). */
export function spotifyEmbed(url?: string): string | undefined {
  const m = url?.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/)
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : undefined
}

export function driveFolderId(url?: string): string | undefined {
  return url?.match(/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)/)?.[1]
}

export function driveFileId(url?: string): string | undefined {
  return url?.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/)?.[1]
}

/** Busca de reserva quando a música ainda não tem link cadastrado. */
export function searchLinks(song: Pick<Song, 'title' | 'artist'>) {
  const q = encodeURIComponent([song.title, song.artist].filter(Boolean).join(' '))
  return { youtube: `https://www.youtube.com/results?search_query=${q}`, spotify: `https://open.spotify.com/search/${q}`, cifra: `https://www.cifraclub.com.br/?q=${q}` }
}

/** Uma playlist do YouTube que toca as músicas em sequência (embed, sem conta). */
export function youtubeQueue(songs: Song[]): string | undefined {
  const ids = songs.map((s) => youtubeId(s.links.youtube)).filter(Boolean) as string[]
  if (!ids.length) return undefined
  const [first, ...rest] = ids
  return `https://www.youtube-nocookie.com/embed/${first}?rel=0${rest.length ? `&playlist=${rest.join(',')}` : ''}`
}

/** Datas do espaço: de 4 semanas atrás em diante (máx. 8); a escolhida ou a próxima a partir de hoje. */
export function spaceDates(schedules: Schedule[], today: LocalDate, wanted?: string) {
  const back = new Date(`${today}T12:00:00Z`)
  back.setUTCDate(back.getUTCDate() - 28)
  const from = back.toISOString().slice(0, 10)
  const dates = schedules
    .flatMap((s) => s.columns.map((col) => ({ s, col })))
    .filter((d) => (d.col.endDate ?? d.col.date) >= from)
    .sort((a, b) => a.col.date.localeCompare(b.col.date))
    .slice(0, 8)
  const selected = dates.find((d) => d.col.id === wanted) ?? dates.find((d) => (d.col.endDate ?? d.col.date) >= today) ?? dates.at(-1)
  return { dates, selected }
}
