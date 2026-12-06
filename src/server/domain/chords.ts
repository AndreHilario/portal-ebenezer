/**
 * Cifras em texto: reconhece acordes, transpõe e monta a cifra em unidades "acorde sobre sílaba".
 * Aceita os dois formatos comuns:
 *  - acordes numa linha e a letra embaixo (como no Cifra Club, colado do jeito que vem);
 *  - acordes no meio da letra entre colchetes: "Até [D]aqui nos a[G]judou".
 * A renderização quebra linha por palavra (nunca no meio), então funciona em 320 px com letra grande.
 */
import { parseKey } from './music'

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm'])

const CHORD = /^([A-G](?:#|b)?)((?:maj|min|dim|aug|sus|add|m|M|°|ø|\+|-|\d|\(|\)|#|b|º)*)(?:\/([A-G](?:#|b)?))?$/

export function isChord(token: string): boolean {
  return CHORD.test(token)
}

function noteIndex(n: string): number {
  const i = SHARP.indexOf(n)
  return i >= 0 ? i : FLAT.indexOf(n)
}

/** Distância em semitons de um tom para outro (C → D = 2; G → F = 10). */
export function semitonesBetween(from: string, to: string): number {
  const a = parseKey(from)
  const b = parseKey(to)
  if (!a || !b) return 0
  return (b.root - a.root + 12) % 12
}

/** Escreve com bemóis nos tons que pedem bemol (F, Bb, Eb, Dm, Gm…). */
export function prefersFlats(key?: string): boolean {
  return !!key && FLAT_KEYS.has(key.trim())
}

export function transposeNote(note: string, semitones: number, flats: boolean): string {
  const i = noteIndex(note)
  if (i < 0) return note
  return (flats ? FLAT : SHARP)[(((i + semitones) % 12) + 12) % 12]
}

export function transposeChord(chord: string, semitones: number, flats = false): string {
  const m = chord.match(CHORD)
  if (!m || semitones % 12 === 0) return chord
  const [, root, quality, bass] = m
  return transposeNote(root, semitones, flats) + quality + (bass ? '/' + transposeNote(bass, semitones, flats) : '')
}

/** Tom transposto, com a grafia usual (Bb, Eb, F#…). */
export function transposeKey(key: string, semitones: number): string {
  const k = parseKey(key)
  if (!k) return key
  const root = (((k.root + semitones) % 12) + 12) % 12
  const suffix = k.minor ? 'm' : ''
  return FLAT_KEYS.has(FLAT[root] + suffix) ? FLAT[root] + suffix : SHARP[root] + suffix
}

/** Primeiro acorde da cifra (para adivinhar o tom quando não foi informado). */
export function firstChord(chart: string): string | undefined {
  for (const line of parseChart(chart))
    for (const u of line.kind === 'lyric' ? line.words.flat() : line.kind === 'chords' ? line.chords.map((c) => ({ chord: c })) : [])
      if (u.chord) return u.chord.split('/')[0]
  return undefined
}

/* -------------------------------------------------------------- estrutura */
export type Unit = { chord?: string; text: string }
/** Uma palavra = uma ou mais unidades coladas (acorde no meio da palavra). Nunca quebra dentro. */
export type Word = Unit[]
export type ChartLine =
  | { kind: 'section'; text: string }
  | { kind: 'chords'; chords: string[] }
  | { kind: 'lyric'; words: Word[] }
  | { kind: 'blank' }

const SECTION = /^\s*[\[{(]?\s*(intro|introdução|refrão|refrao|coro|verso|estrofe|ponte|pré-refrão|pre-refrao|final|solo|interlúdio|interludio|parte\s*\d+|\d+ª?\s*parte)\b[^\]})]*[\]})]?\s*:?\s*$/i

function chordTokens(line: string): { chord: string; col: number }[] | null {
  const out: { chord: string; col: number }[] = []
  const re = /\S+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(line))) {
    const tok = m[0].replace(/^\(|\)$/g, '')
    if (tok === '|' || tok === '-' || /^x\d+$/i.test(tok)) continue
    if (!isChord(tok)) return null
    out.push({ chord: tok, col: m.index })
  }
  return out.length ? out : null
}

/** Quebra unidades (acorde + trecho) em palavras, preservando acordes no meio da palavra. */
function toWords(units: Unit[]): Word[] {
  const words: Word[] = []
  let current: Word = []
  for (const u of units) {
    const parts = u.text.split(/(\s+)/)
    let chord = u.chord
    for (const p of parts) {
      if (/^\s+$/.test(p)) {
        if (current.length) words.push(current)
        current = []
        continue
      }
      if (!p && !chord) continue
      current.push({ chord, text: p })
      chord = undefined
    }
  }
  if (current.length) words.push(current)
  return words
}

function inlineUnits(line: string): Unit[] {
  const units: Unit[] = []
  const re = /\[([^\]]+)\]/g
  let last = 0
  let chord: string | undefined
  let m: RegExpExecArray | null
  while ((m = re.exec(line))) {
    if (!isChord(m[1].trim())) continue
    units.push({ chord, text: line.slice(last, m.index) })
    chord = m[1].trim()
    last = m.index + m[0].length
  }
  units.push({ chord, text: line.slice(last) })
  return units.filter((u) => u.chord || u.text)
}

function mergeOver(chords: { chord: string; col: number }[], lyric: string): Unit[] {
  const units: Unit[] = []
  const padded = lyric.padEnd(chords.at(-1)!.col + 1, ' ')
  if (chords[0].col > 0) units.push({ text: padded.slice(0, chords[0].col) })
  chords.forEach((c, i) => units.push({ chord: c.chord, text: padded.slice(c.col, chords[i + 1]?.col ?? padded.length) }))
  return units
}

export function parseChart(text: string): ChartLine[] {
  const raw = text.replace(/\t/g, '    ').replace(/\r/g, '').split('\n')
  const out: ChartLine[] = []
  for (let i = 0; i < raw.length; i++) {
    const line = raw[i].replace(/\s+$/, '')
    if (!line.trim()) {
      if (out.at(-1)?.kind !== 'blank' && out.length) out.push({ kind: 'blank' })
      continue
    }
    if (SECTION.test(line)) {
      out.push({ kind: 'section', text: line.trim().replace(/^[\[{(]\s*|\s*[\]})]?\s*:?$/g, '') })
      continue
    }
    const chords = chordTokens(line)
    if (chords) {
      const next = raw[i + 1]?.replace(/\s+$/, '') ?? ''
      if (next.trim() && !chordTokens(next) && !SECTION.test(next) && !/\[[^\]]+\]/.test(next)) {
        out.push({ kind: 'lyric', words: toWords(mergeOver(chords, next)) })
        i++
      } else out.push({ kind: 'chords', chords: chords.map((c) => c.chord) })
      continue
    }
    out.push({ kind: 'lyric', words: toWords(inlineUnits(line)) })
  }
  while (out.at(-1)?.kind === 'blank') out.pop()
  return out
}

/** Aplica a transposição em toda a cifra já estruturada. */
export function transposeChart(lines: ChartLine[], semitones: number, flats: boolean): ChartLine[] {
  if (semitones % 12 === 0) return lines
  const t = (c: string) => transposeChord(c, semitones, flats)
  return lines.map((l) =>
    l.kind === 'chords'
      ? { kind: 'chords', chords: l.chords.map(t) }
      : l.kind === 'lyric'
        ? { kind: 'lyric', words: l.words.map((w) => w.map((u) => (u.chord ? { ...u, chord: t(u.chord) } : u))) }
        : l,
  )
}
