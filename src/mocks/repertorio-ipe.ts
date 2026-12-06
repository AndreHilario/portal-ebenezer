/**
 * REPERTÓRIO DO LOUVOR (IPE) — edite aqui para cadastrar músicas e links.
 *
 * Como cadastrar:
 *   song('Bondade de Deus', {
 *     artist: 'Isaías Saad',
 *     key: 'G',            // tom usado na igreja: C, G, Bb, F#m...  (gera a sugestão de capotraste)
 *     bpm: 72,             // liga o metrônomo na página da música
 *     youtube: 'https://www.youtube.com/watch?v=XXXXXXXXXXX',   // toca dentro do app
 *     spotify: 'https://open.spotify.com/track/XXXXXXXX',        // toca dentro do app
 *     cifra: 'https://drive.google.com/file/d/XXXX/view',        // ou link do Cifra Club
 *     audio: 'https://drive.google.com/file/d/XXXX/view',        // guia/ensaio gravado no Drive
 *     tags: ['Adoração'],
 *     aliases: ['Bondade'],  // outros nomes como ela aparece na escala
 *     chordsKey: 'C',      // tom em que a cifra abaixo está escrita
 *     chords: `
 * [Intro]
 * C  G  Am  F
 *
 *  C            G
 * Até aqui nos ajudou
 * `,                     // cole a cifra como vem do Cifra Club; o app mostra no tom de `key`
 *   }),
 *
 * O app casa estas músicas com o texto da escala (linhas "Cântico" e "Hino") pelo
 * número do hinário ("239 - ...") ou pelo título (sem acento e sem maiúsculas).
 * Depois de salvar, reinicie o `npm run dev` (o catálogo é recarregado ao iniciar).
 * Música sem link continua útil: o app oferece busca no YouTube, Spotify e Cifra Club.
 */
import type { Song } from '@/server/domain/types'

type SongInput = {
  number?: string
  artist?: string
  key?: string
  bpm?: number
  youtube?: string
  spotify?: string
  audio?: string
  cifra?: string
  letra?: string
  chords?: string
  chordsKey?: string
  tags?: string[]
  aliases?: string[]
  notes?: string
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

function song(title: string, o: SongInput = {}): Omit<Song, 'tenantId' | 'ministryId'> {
  return {
    id: `song-${o.number ? o.number + '-' : ''}${slug(title)}`,
    title,
    number: o.number,
    artist: o.artist,
    key: o.key,
    bpm: o.bpm,
    aliases: o.aliases,
    tags: [...(o.number ? ['Hino'] : ['Cântico']), ...(o.tags ?? [])],
    links: { youtube: o.youtube, spotify: o.spotify, audio: o.audio, cifra: o.cifra, letra: o.letra },
    notes: o.notes,
    chords: o.chords?.replace(/^\n/, ''),
    chordsKey: o.chordsKey,
  }
}

const NATAL = ['Natal']

export const IPE_LOUVOR_SONGS = [
  // ---------------------------------------------------------------- cânticos
  song('A Ele a glória'),
  song('Aclame ao Senhor'),
  song('Bondade de Deus'),
  song('Cristo, Tu és meu refúgio'),
  song('De todas as tribos'),
  song('É teu povo'),
  song('Em amor por mim'),
  song('Jesus em Tua presença'),
  song('Jesus, obrigado'),
  song('Nas estrelas'),
  song('Nosso Deus é poderoso'),
  song('Perante o trono'),
  song('Perdão e graça'),
  song('Poder da cruz'),
  song('Queremos dar-Te glória'),
  song('Rei da criação'),
  song('Salvador Maravilhoso'),
  song('Salvo pela graça'),
  song('Só em Jesus'),
  song('Teu nome é santo'),
  song('Tudo o que sou', { aliases: ['Em tuas mãos'] }),

  // ------------------------------------------------------------------- hinos
  song('Trindade santíssima', { number: '11' }),
  song('Ao pé da cruz', { number: '107' }),
  song('Chuvas de Bênçãos', { number: '172' }),
  song('Oh! Vinde fiéis', { number: '230', tags: NATAL }),
  song('O primeiro Natal', { number: '231', tags: NATAL }),
  song('Jesus nasceu', { number: '237', tags: NATAL }),
  song('Nasce Jesus', { number: '239', tags: NATAL }),
  song('O nascimento de Jesus', { number: '241', tags: NATAL }),
  song('Noite de paz', {
    number: '243',
    tags: NATAL,
    // EXEMPLO (só a harmonia tradicional, sem a letra): troque pela cifra completa com letra.
    chordsKey: 'C',
    chords: `
[Estrofe]
C              C
G7             C
F      C       F      C
G7     C       Am
C      G7      C
`,
  }),
  song('Homens sábios e de bem', { number: '245', tags: NATAL }),
  song('Renovação', { number: '299' }),
]

/** Pasta do Drive com as cifras do Louvor (aparece no Espaço do Louvor). */
export const IPE_CIFRAS_DRIVE = 'https://drive.google.com/drive/folders/1IolVZa2EVXW0zzr_rQxPRBvmsKfWQLPu?usp=sharing'
