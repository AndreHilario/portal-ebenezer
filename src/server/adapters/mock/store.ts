import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import type { Tables, TableName, Tenant } from '@/server/domain/types'
import { IPE_MOTTO, LOUVOR_SPACE, buildSeed, seedSongs } from '@/mocks/seed'
import { applyPersonas } from '@/mocks/personas'

export type StoreData = { version: number; tenants: Tenant[] } & { [K in TableName]: Tables[K][] }

const STORE_VERSION = 1
const DIR = path.join(process.cwd(), '.mock-data')
const FILE = path.join(DIR, 'store.json')

type Holder = { data: StoreData | null; persist: 'memory' | 'file' }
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
    if (persist === 'file') saveStore()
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
  const catalog = seedSongs()
  const tenants = new Set(catalog.map((s) => s.tenantId))
  data.songs = [...(data.songs ?? []).filter((s) => !tenants.has(s.tenantId)), ...catalog]
  data.songSuggestions ??= []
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
