import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import type { Tables, TableName, Tenant } from '@/server/domain/types'
import { IPE_ARRIVAL, IPE_MOTTO, LOUVOR_SPACE, buildSeed, seedSongs } from '@/mocks/seed'
import { applyPersonas } from '@/mocks/personas'

export type StoreData = {
  version: number
  tenants: Tenant[]
  /** Último valor do seed aplicado em cada campo que segue o código (ver followSeed). */
  seedApplied?: Record<string, string>
} & { [K in TableName]: Tables[K][] }

const STORE_VERSION = 1
const DIR = path.join(process.cwd(), '.mock-data')
const FILE = path.join(DIR, 'store.json')

type Holder = { data: StoreData | null; persist: 'memory' | 'file'; codeVersion?: symbol }

/**
 * Muda toda vez que este módulo é reavaliado. No `npm run dev`, salvar o repertório
 * (src/mocks/repertorio-ipe.ts) reavalia seed.ts e este arquivo: aí o catálogo é relido
 * na próxima requisição, sem reiniciar o servidor nem perder o que você mudou no app.
 */
const CODE_VERSION = Symbol('code')
const g = globalThis as unknown as { __portalStore?: Holder }

function readFile(): StoreData | null {
  try {
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8')) as StoreData
    return raw.version === STORE_VERSION ? raw : null
  } catch {
    return null
  }
}

export function getStore(persist: 'memory' | 'file'): StoreData {
  const holder = (g.__portalStore ??= { data: null, persist })
  if (!holder.data) {
    holder.data = (persist === 'file' && readFile()) || buildSeed()
    migrate(holder.data)
    applyPersonas(holder.data) // contas de demonstração (membro e líder), também em dados já salvos
    holder.codeVersion = CODE_VERSION
    if (persist === 'file') saveStore()
  } else if (holder.codeVersion !== CODE_VERSION) {
    syncFromCode(holder.data)
    holder.codeVersion = CODE_VERSION
    if (holder.persist === 'file') saveStore()
  }
  return holder.data
}

/**
 * Atualiza dados salvos por versões anteriores do protótipo (sem apagar nada do que você mudou):
 * redesign "Pedra de Ajuda" acrescentou lema, novos campos de tema e cores de ministério.
 */
function migrate(data: StoreData) {
  const seed = buildSeed()
  for (const t of data.tenants) {
    const fresh = seed.tenants.find((x) => x.id === t.id)
    const theme = t.theme as Partial<Tenant['theme']> & Record<string, unknown>
    if (!t.motto) t.motto = fresh?.motto ?? { ...IPE_MOTTO, enabled: false }
    // fachada da IPE: entra uma vez; depois segue o seed (followSeed) até alguém editar no admin
    if (t.id === 'tenant-ipe' && !t.settings.arrival) t.settings.arrival = structuredClone(IPE_ARRIVAL)
    if (!theme.alert) {
      t.theme = {
        ...(fresh?.theme ?? seed.tenants[0].theme),
        primary: theme.primary ?? seed.tenants[0].theme.primary,
        logoUrl: theme.logoUrl ?? seed.tenants[0].theme.logoUrl,
        bannerUrl: theme.bannerUrl ?? seed.tenants[0].theme.bannerUrl,
      }
    }
  }
  const OLD_COLORS: Record<string, string> = { '#2E7D5B': '#554077', '#3A6EA5': '#225176', '#8A5A2B': '#5F4025' }
  for (const m of data.ministries) if (OLD_COLORS[m.color]) m.color = OLD_COLORS[m.color]

  // Espaço do Louvor: liga o espaço uma vez (o admin pode mudar depois) e recarrega o catálogo
  // de músicas do código a cada início (src/mocks/repertorio-ipe.ts é a fonte da verdade).
  const louvor = data.ministries.find((m) => m.id === 'm-louvor')
  if (louvor && !louvor.space) louvor.space = structuredClone(LOUVOR_SPACE)
  data.songSuggestions ??= []
  syncFromCode(data)
}

/** O que vem do código: o catálogo de músicas (sempre) e os campos do seed ainda não editados. */
function syncFromCode(data: StoreData) {
  const catalog = seedSongs()
  const tenants = new Set(catalog.map((s) => s.tenantId))
  data.songs = [...(data.songs ?? []).filter((s) => !tenants.has(s.tenantId)), ...catalog]
  followSeed(data)
}

/* ---------------------------------------------------------------- campos que seguem o seed */

type Fields = Record<string, unknown>
const SEED_FIELDS = ['motto', 'settings.about', 'settings.arrival', 'settings.address', 'settings.mapsQuery', 'settings.serviceTimes', 'settings.socials'] as const

const getAt = (obj: unknown, path: string) => path.split('.').reduce<unknown>((o, k) => (o as Fields | undefined)?.[k], obj)
function setAt(obj: unknown, path: string, value: unknown) {
  const keys = path.split('.')
  const parent = keys.slice(0, -1).reduce<unknown>((o, k) => (o as Fields)[k], obj) as Fields
  parent[keys.at(-1)!] = structuredClone(value)
}

/**
 * Valores que versões anteriores do seed gravaram no store. Servem só para a primeira vez
 * (quando ainda não havia `seedApplied`): se o dado salvo é um desses, ninguém o editou.
 */
const LEGACY: Partial<Record<(typeof SEED_FIELDS)[number], (v: unknown) => boolean>> = {
  motto: (v) => (v as Tenant['motto'] | undefined)?.bibleVersion === 'ARA' && (v as Tenant['motto']).text === 'Até aqui nos ajudou o Senhor.',
  'settings.about': (v) => typeof v === 'string' && v.includes('comprometida com a Palavra, a comunhão e o serviço'),
  'settings.arrival': (v) => {
    const l = (v as { landmarks?: string[] } | undefined)?.landmarks ?? []
    return !!l[0]?.startsWith('Prédio claro de três andares') || !!l[1]?.includes('McDonald')
  },
}

/**
 * Mudou o seed (src/mocks/seed.ts)? O campo acompanha, desde que ninguém o tenha editado
 * no admin desde a última vez que o seed foi aplicado. Edição feita no app sempre vence.
 */
export function followSeed(data: StoreData, seed: StoreData = buildSeed()) {
  const applied = (data.seedApplied ??= {})
  for (const t of data.tenants) {
    const fresh = seed.tenants.find((x) => x.id === t.id)
    if (!fresh) continue
    for (const path of SEED_FIELDS) {
      const want = getAt(fresh, path)
      if (want === undefined) continue
      const key = `${t.id}:${path}`
      const now = JSON.stringify(getAt(t, path))
      const next = JSON.stringify(want)
      if (applied[key] === undefined) applied[key] = LEGACY[path]?.(getAt(t, path)) ? now : next
      if (now === applied[key] && now !== next) setAt(t, path, want)
      applied[key] = next
    }
  }
}

export function saveStore() {
  const holder = g.__portalStore
  if (!holder?.data || holder.persist !== 'file') return
  try {
    fs.mkdirSync(DIR, { recursive: true })
    const tmp = `${FILE}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(holder.data, null, 1))
    fs.renameSync(tmp, FILE)
  } catch (err) {
    // Ambientes somente leitura (ex.: serverless): segue só em memória.
    console.warn('[mock] não foi possível gravar .mock-data/store.json:', (err as Error).message)
    holder.persist = 'memory'
  }
}

export function resetStore() {
  const holder = g.__portalStore
  if (!holder) return
  holder.data = buildSeed()
  migrate(holder.data)
  applyPersonas(holder.data)
  saveStore()
}

export { STORE_VERSION }
