/**
 * Dados iniciais (seed) da IPE.
 * - Estrutura de ministérios, salas e funções definida pela igreja.
 * - Escalas de dezembro/2026 transcritas das planilhas enviadas (Louvor e Diáconos).
 * - Dados que ainda não temos (endereço, horários exatos, sobrenomes) ficam
 *   como "a configurar" e são editáveis pelo admin.
 */
import { randomUUID } from 'node:crypto'
import type {
  Category, Cell, Link, Ministry, MinistryFunction, Person, RowDef, Schedule, Song, Tenant, Announcement,
} from '@/server/domain/types'
import type { StoreData } from '@/server/adapters/mock/store'
import { IPE_CIFRAS_DRIVE, IPE_LOUVOR_SONGS } from './repertorio-ipe'

const T = 'tenant-ipe'

/** Fachada da IPE (foto enviada pela igreja) e o que dá para reconhecer nela. */
export const IPE_ARRIVAL = {
  photoUrl: '/tenants/ipe/fachada.jpg',
  photoAlt:
    'Fachada da igreja ao entardecer: prédio verde de três andares com o nome Igreja Presbiteriana do Brasil e o símbolo da árvore verde, a palavra Ebenézer escrita na vertical, entrada sob um toldo preto e portão de grade.',
  landmarks: [
    'Prédio verde com o nome “Igreja Presbiteriana do Brasil”',
    'Em frente ao Ambulatório Médico de Especialidades (AME) Taubaté e próximo ao Parque Municipal - SEDES',
  ],
}
const NOW = '2026-12-01T12:00:00.000Z'

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

/* ------------------------------------------------------------------ tenant */
export const IPE_MOTTO: Tenant['motto'] = {
  enabled: true,
  text: 'Até aqui o Senhor nos ajudou.',
  reference: '1 Samuel 7.12',
  referenceShort: '1Sm 7.12',
  referenceSpoken: 'Primeiro Samuel, capítulo 7, versículo 12, Nova Almeida Atualizada',
  bibleVersion: 'NAA',
  showInExports: true,
  showOnLogin: true,
}

const tenant: Tenant = {
  id: T,
  slug: 'ipe',
  name: 'Igreja Presbiteriana Ebenézer Taubaté',
  shortName: 'IPE Taubaté',
  timezone: 'America/Sao_Paulo',
  createdAt: NOW,
  theme: {
    primary: '#005B40',
    accent: '#C59544',
    alert: '#B85C3B',
    neutralHue: 80,
    direction: 'memorial',
    fontHeading: 'literata',
    texture: 'stone',
    watermark: 'stones',
    logoUrl: '/tenants/ipe/logo.png',
    bannerUrl: '/tenants/ipe/banner.png',
  },
  motto: IPE_MOTTO,
  settings: {
    about:
      'Somos uma igreja presbiteriana em Taubaté, comprometida com a exposição fiel das Escrituras, a comunhão e o serviço. Venha nos visitar: será uma alegria receber você!',
    address: 'Avenida Amador Bueno da Veiga, Jardim Jaraguá, 239',
    mapsQuery: 'Igreja Presbiteriana Ebenézer Taubaté',
    phone: '',
    whatsapp: '',
    email: '',
    socials: {
      instagram: 'https://www.instagram.com/ip.ebenezertaubate/',
      spotify: 'https://open.spotify.com/show/57q9hWpcYGxiu1jboh3p4a',
    },
    serviceTimes: [
      { label: 'Escola Bíblica Dominical', weekday: 0, time: '09:00' },
      { label: 'Culto', weekday: 0, time: '18:30' },
      { label: 'Culto de Ceia', weekday: 0, time: '09:00', repeat: 'monthly-five', nth: 3, note: 'A EBD acontece logo após o culto' },
      { label: 'Estudo bíblico com o Pastor', weekday: 4, time: '19:45', note: 'Na igreja', topic: '' },
      { label: 'Reunião de oração', weekday: 2, time: '20:00', repeat: 'monthly', nth: 1, note: 'Na igreja' },
    ],
    periodTimes: { morning: '09:00', night: '18:00' },
    arrival: IPE_ARRIVAL,
  },
}

/* --------------------------------------------------------------- ministérios */
const fn = (ministryId: string, name: string, sort: number): MinistryFunction => ({
  id: `f-${ministryId.slice(2)}-${slug(name)}`,
  tenantId: T,
  ministryId,
  name,
  sort,
})

// Louvor: segue exatamente a planilha "ESCALA - 2026"
const M_LOUVOR = 'm-louvor'
const louvorFns = ['Pregação', 'Direção do culto', 'Som', 'Mídia', 'Vocal', 'Violão', 'Baixo', 'Bateria', 'Guitarra', 'Teclado'].map(
  (n, i) => fn(M_LOUVOR, n, i),
)
const lf = (name: string) => louvorFns.find((f) => f.name === name)!.id

const row = (id: string, label: string, p: Partial<RowDef>): RowDef => ({
  id,
  label,
  kind: 'person',
  qty: 1,
  period: 'day',
  allowsGuests: true,
  ...p,
})

const louvorRows: RowDef[] = [
  row('pregador', 'Pregador', { functionId: lf('Pregação'), period: 'night', color: '#C6EFCE' }),
  row('direcao', 'Direção · culto', { functionId: lf('Direção do culto'), period: 'night', color: '#C6EFCE' }),
  row('som', 'Som', { functionId: lf('Som'), color: '#BDD7EE' }),
  row('midia', 'Mídia', { functionId: lf('Mídia'), color: '#BDD7EE' }),
  row('vocal-m', 'Vocal · manhã', { functionId: lf('Vocal'), qty: 3, period: 'morning', color: '#5BE58A' }),
  row('vocal-n', 'Vocal · noite', { functionId: lf('Vocal'), qty: 3, period: 'night', color: '#C8F02D' }),
  row('violao-m', 'Violão · manhã', { functionId: lf('Violão'), period: 'morning', color: '#E9C8EE' }),
  row('violao-n', 'Violão · noite', { functionId: lf('Violão'), period: 'night', color: '#E9C8EE' }),
  row('baixo-m', 'Baixo · manhã', { functionId: lf('Baixo'), period: 'morning', color: '#FFC000' }),
  row('baixo-n', 'Baixo · noite', { functionId: lf('Baixo'), period: 'night', color: '#FFC000' }),
  row('bateria-m', 'Bateria · manhã', { functionId: lf('Bateria'), period: 'morning', color: '#A9D08E' }),
  row('bateria-n', 'Bateria · noite', { functionId: lf('Bateria'), period: 'night', color: '#A9D08E' }),
  row('guitarra-m', 'Guitarra · manhã', { functionId: lf('Guitarra'), period: 'morning', color: '#F4B084' }),
  row('guitarra-n', 'Guitarra · noite', { functionId: lf('Guitarra'), period: 'night', color: '#F4B084' }),
  row('teclado-m', 'Teclado · manhã', { functionId: lf('Teclado'), period: 'morning', color: '#C8F02D' }),
  row('teclado-n', 'Teclado · noite', { functionId: lf('Teclado'), period: 'night', color: '#C8F02D' }),
  row('cantico-ebd', 'Cântico · EBD', { kind: 'text', qty: 2, period: 'morning', color: '#9BC2E6' }),
  row('hino-ebd', 'Hino · EBD', { kind: 'text', qty: 1, period: 'morning', color: '#9BC2E6' }),
  row('cantico-culto', 'Cântico · culto', { kind: 'text', qty: 3, period: 'night', color: '#B4A7E5' }),
  row('hino-culto', 'Hino · culto', { kind: 'text', qty: 2, period: 'night', color: '#B4A7E5' }),
]

// Diáconos: plantão semanal (domingo a sábado) + auxiliar da Ceia
const M_DIACONOS = 'm-diaconos'
const diacFns = [fn(M_DIACONOS, 'Plantão', 0), fn(M_DIACONOS, 'Auxiliar da Ceia', 1)]
const diacRows: RowDef[] = [
  row('plantao', 'Plantão', { functionId: diacFns[0].id, qty: 2, period: 'week', allowsGuests: false }),
  row('aux-ceia', 'Aux. Ceia', { functionId: diacFns[1].id, qty: 1, period: 'week', allowsGuests: false }),
]

// EBD: salas (categorias) com quantidade de professores; espaço para novas salas
const M_EBD = 'm-ebd'
const ebdFns = [fn(M_EBD, 'Professor', 0)]
const salas: Category[] = [
  { name: 'Pré-adolescentes', capacity: 3, allowsGuests: false },
  { name: 'Adolescentes', capacity: 4, allowsGuests: true },
  { name: 'Jovens', capacity: 3, allowsGuests: true },
  { name: 'Adultos', capacity: 5, allowsGuests: false },
].map((s, i) => ({
  id: `c-ebd-${slug(s.name)}`,
  tenantId: T,
  ministryId: M_EBD,
  name: s.name,
  description: s.allowsGuests
    ? `${s.capacity} professores + convidados com aulas espontâneas`
    : `${s.capacity} professores`,
  capacity: s.capacity,
  allowsGuests: s.allowsGuests,
  sort: i,
  archived: false,
}))
const ebdRows: RowDef[] = salas.map((s) =>
  row(`sala-${s.id}`, s.name, {
    categoryId: s.id,
    functionId: ebdFns[0].id,
    period: 'morning',
    allowsGuests: s.allowsGuests,
  }),
)

export const LOUVOR_SPACE: NonNullable<Ministry['space']> = {
  enabled: true,
  repertoire: true,
  resources: [{ id: 'res-cifras', label: 'Cifras do Louvor', url: IPE_CIFRAS_DRIVE, kind: 'drive-folder' }],
}

/** Catálogo do repertório (código = fonte da verdade; ver src/mocks/repertorio-ipe.ts). */
export function seedSongs(): Song[] {
  return IPE_LOUVOR_SONGS.map((s) => ({ ...s, tenantId: T, ministryId: M_LOUVOR }))
}

const ministries: Ministry[] = [
  {
    id: M_LOUVOR, tenantId: T, name: 'Louvor', slug: 'louvor', color: '#554077', icon: 'music',
    description: 'Escala do culto: pregação, direção, som, mídia, músicos e repertório.',
    columnMode: 'sundays', sort: 0, rowTemplate: louvorRows,
    space: LOUVOR_SPACE,
  },
  {
    id: M_EBD, tenantId: T, name: 'EBD', slug: 'ebd', color: '#225176', icon: 'book-open',
    description: 'Escola Bíblica Dominical: professores por sala.',
    columnMode: 'sundays', sort: 1, rowTemplate: ebdRows,
  },
  {
    id: M_DIACONOS, tenantId: T, name: 'Diáconos', slug: 'diaconos', color: '#5F4025', icon: 'hand-heart',
    description: 'Plantão semanal dos diáconos e auxílio na Ceia.',
    columnMode: 'weeks', sort: 2, rowTemplate: diacRows,
  },
]

/* ------------------------------------------------------------------ pessoas */
const people = new Map<string, Person>()
const links: Link[] = []

function person(name: string): Person {
  const id = `p-${slug(name)}`
  let p = people.get(id)
  if (!p) {
    p = {
      id, tenantId: T, name, status: 'active', icsToken: randomUUID().replace(/-/g, ''),
      // já nasce com link de convite: o admin só copia e envia
      inviteToken: randomUUID().replace(/-/g, '').slice(0, 24),
      reminders: { dayBefore: true, hoursBefore: true }, createdAt: NOW,
    }
    people.set(id, p)
  }
  return p
}

function link(name: string, ministryId: string, functionId: string, categoryId?: string) {
  const p = person(name)
  const existing = links.find((l) => l.personId === p.id && l.ministryId === ministryId && l.categoryId === categoryId)
  if (existing) {
    if (!existing.functionIds.includes(functionId)) existing.functionIds.push(functionId)
  } else {
    links.push({ id: `l-${p.id}-${ministryId}${categoryId ? '-' + categoryId : ''}`, tenantId: T, personId: p.id, ministryId, categoryId, functionIds: [functionId] })
  }
  return p.id
}

/* ------------------------------------------------------------ escalas dez/26 */
type Grid = Record<string, (string | string[])[]>

function buildSchedule(id: string, ministry: Ministry, month: string, dates: string[], grid: Grid, opts: { weeks?: boolean; notes?: Record<number, string> } = {}): Schedule {
  const columns = dates.map((date, i) => {
    const end = opts.weeks ? addDaysIso(date, 6) : undefined
    return { id: `${id}-c${i + 1}`, date, endDate: end, note: opts.notes?.[i] }
  })
  const cells: Cell[] = []
  for (const r of ministry.rowTemplate) {
    const values = grid[r.id]
    if (!values) continue
    values.forEach((v, ci) => {
      const names = Array.isArray(v) ? v : [v]
      names.forEach((name, index) => {
        if (!name) return
        const columnId = columns[ci].id
        if (r.kind === 'text' || name.startsWith('~')) {
          cells.push({ rowId: r.id, columnId, index, text: name.replace(/^~/, '') })
        } else {
          const personId = link(name, ministry.id, r.functionId!, r.categoryId)
          cells.push({ rowId: r.id, columnId, index, personId })
        }
      })
    })
  }
  return {
    id, tenantId: T, ministryId: ministry.id, month, title: '', status: 'published', columns,
    rows: ministry.rowTemplate.map((r) => ({ ...r })), cells, notes: '', publishedAt: NOW, updatedAt: NOW,
  }
}

function addDaysIso(s: string, n: number) {
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + n))
  return dt.toISOString().slice(0, 10)
}

const DEZ = ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']

// "~Nome" = texto livre (convidado / não identificado). "Pastor" na bateria fica como
// texto até o admin vincular à pessoa certa.
const louvorDez = buildSchedule('s-louvor-2026-12', ministries[0], '2026-12', DEZ, {
  pregador: ['Pr. Marcelo', 'Pr. Marcelo', 'Pr. Marcelo', 'Pr. Marcelo'],
  direcao: ['Pb. Thiago', 'Pb. Daniel', 'Pb. Flávio', 'Pb. Marcelo'],
  som: ['Kelvyn', 'Miguel', 'Ricardo', 'Kelvyn'],
  midia: ['Lucas', 'Vitor', 'Lucas', 'Vitor'],
  'vocal-m': [['Yolanda', 'Vitória', 'Pedro'], ['Patricia', 'Rebeca', 'Gerson'], ['Rebeca', 'Vitória', 'Pedro'], ['Yolanda', 'Patricia', 'Gerson']],
  'vocal-n': [['Quezia', 'Milli', 'Talissa'], ['Camila', 'Zé', 'Yolanda'], ['Milli', 'Patricia', 'Bianca'], ['Zé', 'Quezia', 'Yolanda']],
  'violao-m': ['Miguel', 'Rafael', 'Miguel', 'Rafael'],
  'violao-n': ['Miguel', 'Daniel', 'Miguel', 'Daniel'],
  'baixo-m': ['André', 'Luan', 'André', 'Luan'],
  'baixo-n': ['André', 'Luan', 'André', 'Luan'],
  'bateria-m': ['Natã', 'Tiaguinho', 'Tiaguinho', '~Pastor'],
  'bateria-n': ['Natã', 'Tiago', 'Felipe', '~Pastor'],
  'guitarra-m': ['Pedro', 'Pedro', 'Pedro', 'Pedro'],
  'guitarra-n': ['Eduardo', 'Eduardo', 'Eduardo', 'Eduardo'],
  'teclado-m': ['Carol', 'Adriano', 'Carol', 'Adriano'],
  'teclado-n': ['Carol', 'Adriano', 'Carol', 'Adriano'],
  'cantico-ebd': [
    ['Jesus em Tua presença', 'Perdão e graça'],
    ['Cristo, Tu és meu refúgio', 'É teu povo'],
    ['Salvador Maravilhoso', '230 - Oh! Vinde fiéis'],
    ['Rei da criação', 'Queremos dar-Te glória'],
  ],
  'hino-ebd': ['107 - Ao pé da cruz', '231 - O primeiro Natal', 'De todas as tribos', '172 - Chuvas de Bênçãos'],
  'cantico-culto': [
    ['Jesus, obrigado', 'Salvo pela graça', 'Poder da cruz'],
    ['Teu nome é santo', 'Perante o trono', 'A Ele a glória'],
    ['Nosso Deus é poderoso', 'Nas estrelas', 'Bondade de Deus'],
    ['Só em Jesus', 'Aclame ao Senhor', 'Tudo o que sou (Em tuas mãos)'],
  ],
  'hino-culto': [
    ['239 - Nasce Jesus', 'Em amor por mim'],
    ['237 - Jesus nasceu', '241 - O nascimento de Jesus'],
    ['245 - Homens sábios e de bem', '243 - Noite de paz'],
    ['11 - Trindade santíssima', '299 - Renovação'],
  ],
}, { notes: { 0: 'Ceia' } })

const diaconosDez = buildSchedule('s-diaconos-2026-12', ministries[2], '2026-12', DEZ, {
  plantao: [['Luciano', 'Henrique'], ['Sidnei', 'Gilber'], ['Tiago', 'Luan'], ['Felipe', 'André']],
  'aux-ceia': ['Tiago', '', '', ''],
}, { weeks: true, notes: { 0: 'Ceia' } })

// EBD de dezembro: criada como rascunho vazio, para o líder preencher.
const ebdDez: Schedule = {
  id: 's-ebd-2026-12', tenantId: T, ministryId: M_EBD, month: '2026-12', title: '', status: 'draft',
  columns: DEZ.map((date, i) => ({ id: `s-ebd-2026-12-c${i + 1}`, date })),
  rows: ebdRows.map((r) => ({ ...r })), cells: [], notes: '', updatedAt: NOW,
}

const announcements: Announcement[] = [
  {
    id: 'a-boas-vindas', tenantId: T, title: 'Escalas de dezembro publicadas',
    body: 'As escalas do Louvor e dos Diáconos de dezembro já estão no app. Confira suas datas e ative os lembretes.',
    audience: { type: 'all' }, isPublic: false, pinned: true, createdAt: NOW,
  },
  {
    id: 'a-natal', tenantId: T, title: 'Celebração de Natal',
    body: 'Venha celebrar o nascimento de Jesus conosco nos cultos de dezembro. Traga sua família!',
    audience: { type: 'all' }, isPublic: true, pinned: false, createdAt: NOW, expiresAt: '2026-12-31',
  },
]

export function buildSeed(): StoreData {
  // As escalas precisam rodar antes de ler people/links (elas criam os vínculos).
  const schedules = [louvorDez, diaconosDez, ebdDez]
  return {
    version: 1,
    tenants: [structuredClone(tenant)],
    people: structuredClone([...people.values()]),
    roles: [],
    ministries: structuredClone(ministries),
    categories: structuredClone(salas),
    functions: structuredClone([...louvorFns, ...diacFns, ...ebdFns]),
    links: structuredClone(links),
    schedules: structuredClone(schedules),
    favorites: [],
    reminderToggles: [],
    notifications: [],
    announcements: structuredClone(announcements),
    contactRequests: [],
    audit: [],
    songs: seedSongs(),
    songSuggestions: [],
  }
}
