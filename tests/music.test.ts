import { describe, expect, it } from 'vitest'
import { buildSeed } from '@/mocks/seed'
import { IPE_LOUVOR_SONGS } from '@/mocks/repertorio-ipe'
import {
  capoOptions,
  driveFolderId,
  matchSong,
  normalizeTitle,
  setlistFor,
  songHistory,
  spotifyEmbed,
  youtubeId,
  youtubeQueue,
} from '@/server/domain/music'
import { canUseMinistrySpace, type Actor } from '@/server/domain/permissions'
import type { Person, Song } from '@/server/domain/types'

const seed = buildSeed()
const songs = seed.songs
const louvor = seed.schedules.find((s) => s.id === 's-louvor-2026-12')!

describe('repertório: casar a escala com o catálogo', () => {
  it('normaliza número, acento, pontuação e parênteses', () => {
    expect(normalizeTitle('239 - Nasce Jesus')).toBe('nasce jesus')
    expect(normalizeTitle('Tudo o que sou (Em tuas mãos)')).toBe('tudo o que sou')
    expect(normalizeTitle('Cristo, Tu és meu refúgio')).toBe('cristo tu es meu refugio')
  })

  it('acha pelo número do hinário mesmo com título diferente', () => {
    expect(matchSong('239 - Nascimento', songs)?.title).toBe('Nasce Jesus')
  })

  it('acha por título, apelido e título contido', () => {
    expect(matchSong('salvador maravilhoso', songs)?.id).toBe('song-salvador-maravilhoso')
    expect(matchSong('Em tuas mãos', songs)?.title).toBe('Tudo o que sou')
    expect(matchSong('Tudo o que sou (ao vivo)', songs)?.title).toBe('Tudo o que sou')
    expect(matchSong('Uma música que não existe', songs)).toBeUndefined()
  })

  it('todas as músicas da escala de dezembro estão no catálogo', () => {
    const items = louvor.columns.flatMap((c) => setlistFor(louvor, c.id, songs).flatMap((g) => g.items))
    expect(items.length).toBe(4 * 8)
    expect(items.filter((i) => !i.song).map((i) => i.text)).toEqual([])
  })

  it('setlist de 06/12: manhã (EBD) e noite (culto), na ordem da escala', () => {
    const g = setlistFor(louvor, louvor.columns[0].id, songs)
    expect(g.map((x) => x.period)).toEqual(['morning', 'night'])
    expect(g[0].items.map((i) => i.text)).toEqual(['Jesus em Tua presença', 'Perdão e graça', '107 - Ao pé da cruz'])
    expect(g[1].items.map((i) => i.song?.title)).toEqual(['Jesus, obrigado', 'Salvo pela graça', 'Poder da cruz', 'Nasce Jesus', 'Em amor por mim'])
  })

  it('histórico: em que domingos cada música aparece', () => {
    const h = songHistory(seed.schedules, songs)
    expect(h.get('song-239-nasce-jesus')?.map((d) => d.date)).toEqual(['2026-12-06'])
    // rascunhos não contam
    expect([...h.values()].flat().every((d) => d.scheduleId !== 's-ebd-2026-12')).toBe(true)
  })

  it('ids do catálogo são únicos', () => {
    const ids = IPE_LOUVOR_SONGS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('tom e capotraste', () => {
  it('sugere o capo mais baixo com formas abertas', () => {
    expect(capoOptions('Bb')).toEqual([
      { capo: 1, shape: 'A' },
      { capo: 3, shape: 'G' },
    ])
    expect(capoOptions('G')[0]).toEqual({ capo: 0, shape: 'G' })
    expect(capoOptions('F#m')[0]).toEqual({ capo: 2, shape: 'Em' })
    expect(capoOptions('Eb', 1)).toEqual([{ capo: 1, shape: 'D' }])
  })
  it('tom inválido não quebra', () => {
    expect(capoOptions('H')).toEqual([])
    expect(capoOptions('')).toEqual([])
  })
})

describe('links', () => {
  it('lê o id do YouTube nos formatos comuns', () => {
    for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ?si=x', 'https://www.youtube.com/watch?list=PL1&v=dQw4w9WgXcQ', 'https://youtube.com/shorts/dQw4w9WgXcQ'])
      expect(youtubeId(url)).toBe('dQw4w9WgXcQ')
    expect(youtubeId('https://example.com')).toBeUndefined()
  })
  it('monta o embed do Spotify e a pasta do Drive', () => {
    expect(spotifyEmbed('https://open.spotify.com/intl-pt/track/4uLU6hMCjMI75M1A2tKUQC?si=1')).toBe('https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC')
    expect(driveFolderId('https://drive.google.com/drive/folders/1IolVZa2EVXW0zzr_rQxPRBvmsKfWQLPu?usp=sharing')).toBe('1IolVZa2EVXW0zzr_rQxPRBvmsKfWQLPu')
  })
  it('fila do YouTube toca as músicas em sequência e pula as sem vídeo', () => {
    const mk = (id: string, yt?: string) => ({ id, links: { youtube: yt } }) as Song
    expect(youtubeQueue([mk('a', 'https://youtu.be/aaaaaaaaaaa'), mk('b'), mk('c', 'https://youtu.be/ccccccccccc')])).toBe(
      'https://www.youtube-nocookie.com/embed/aaaaaaaaaaa?rel=0&playlist=ccccccccccc',
    )
    expect(youtubeQueue([mk('b')])).toBeUndefined()
  })
})

describe('acesso ao espaço do ministério', () => {
  const person = { id: 'p1' } as Person
  const member: Actor = { kind: 'person', person, roles: [] }
  const leader: Actor = { kind: 'person', person, roles: [{ id: 'r', tenantId: 't', personId: 'p1', role: 'ministry_leader', ministryId: 'm-louvor' }] }
  const admin: Actor = { kind: 'person', person, roles: [{ id: 'r', tenantId: 't', personId: 'p1', role: 'church_admin' }] }
  it('quem serve no ministério entra; quem não serve, não', () => {
    expect(canUseMinistrySpace(member, 'm-louvor', ['m-louvor'])).toBe(true)
    expect(canUseMinistrySpace(member, 'm-louvor', ['m-diaconos'])).toBe(false)
    expect(canUseMinistrySpace(null, 'm-louvor', [])).toBe(false)
  })
  it('líder do ministério e administração entram mesmo sem vínculo', () => {
    expect(canUseMinistrySpace(leader, 'm-louvor', [])).toBe(true)
    expect(canUseMinistrySpace(leader, 'm-ebd', [])).toBe(false)
    expect(canUseMinistrySpace(admin, 'm-ebd', [])).toBe(true)
  })
})
