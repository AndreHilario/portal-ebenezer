import { describe, expect, it } from 'vitest'
import { firstChord, isChord, parseChart, semitonesBetween, transposeChart, transposeChord, transposeKey } from '@/server/domain/chords'

describe('acordes', () => {
  it('reconhece acordes e não confunde palavras', () => {
    for (const c of ['C', 'Am', 'F#m7', 'Bb', 'G/B', 'D7(9)', 'Esus4', 'C#dim', 'Abmaj7', 'E7/G#', 'Bº']) expect(isChord(c), c).toBe(true)
    for (const w of ['Amor', 'Deus', 'Cristo', 'Glória', 'Bem', 'eu']) expect(isChord(w), w).toBe(false)
  })

  it('transpõe raiz e baixo, com bemóis quando o tom pede', () => {
    expect(transposeChord('G/B', 2)).toBe('A/C#')
    expect(transposeChord('F#m7', -1)).toBe('Fm7')
    expect(transposeChord('C', 10, true)).toBe('Bb')
    expect(transposeChord('C', 10, false)).toBe('A#')
    expect(transposeChord('D7(9)', 12)).toBe('D7(9)')
  })

  it('tom com a grafia usual', () => {
    expect(transposeKey('C', 1)).toBe('Db')
    expect(transposeKey('C', 6)).toBe('F#')
    expect(transposeKey('Am', 1)).toBe('Bbm')
    expect(transposeKey('G', -2)).toBe('F')
    expect(semitonesBetween('C', 'G')).toBe(7)
    expect(semitonesBetween('G', 'F')).toBe(10)
  })
})

describe('cifra em texto', () => {
  const overLyrics = ['[Intro]', 'C  G  Am  F', '', ' C            G', 'Até aqui nos ajudou', '      Am     F', 'o Senhor fiel'].join('\n')

  it('acordes em cima da letra viram acorde sobre a sílaba certa', () => {
    const lines = parseChart(overLyrics)
    expect(lines.map((l) => l.kind)).toEqual(['section', 'chords', 'blank', 'lyric', 'lyric'])
    const l = lines[3]
    if (l.kind !== 'lyric') throw new Error()
    // " C" começa no "t" de "Até": "A" fica sem acorde e "té" recebe o C, na mesma palavra
    expect(l.words[0]).toEqual([{ text: 'A' }, { chord: 'C', text: 'té' }])
    expect(l.words.at(-1)).toEqual([{ text: 'a' }, { chord: 'G', text: 'judou' }])
  })

  it('acordes entre colchetes no meio da letra', () => {
    const [l] = parseChart('Até [D]aqui nos a[G]judou')
    if (l.kind !== 'lyric') throw new Error()
    expect(l.words.map((w) => w.map((u) => `${u.chord ? `[${u.chord}]` : ''}${u.text}`).join(''))).toEqual(['Até', '[D]aqui', 'nos', 'a[G]judou'])
  })

  it('linha de letra sem acordes continua texto normal; palavras nunca são partidas', () => {
    const [l] = parseChart('Grande é o Senhor')
    if (l.kind !== 'lyric') throw new Error()
    expect(l.words.map((w) => w.map((u) => u.text).join(''))).toEqual(['Grande', 'é', 'o', 'Senhor'])
  })

  it('transpõe a cifra inteira e acha o primeiro acorde', () => {
    const t = transposeChart(parseChart(overLyrics), 2, false)
    const chords = t[1]
    expect(chords.kind === 'chords' && chords.chords).toEqual(['D', 'A', 'Bm', 'G'])
    expect(firstChord(overLyrics)).toBe('C')
  })

  it('marcadores de repetição e barras não atrapalham', () => {
    const [l] = parseChart('| G  D | Em  C |  x2')
    expect(l.kind === 'chords' && l.chords).toEqual(['G', 'D', 'Em', 'C'])
  })
})
