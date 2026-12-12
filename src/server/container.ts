import 'server-only'
import { env } from '@/env'
import type { Clock, Db } from './ports'
import { createMockDb } from './adapters/mock/db'

/**
 * Único ponto que conhece os adaptadores. Services e componentes recebem
 * as portas daqui, nunca importam adapters/* diretamente.
 */
type Container = { db: Db; clock: Clock; dataSource: 'mock' | 'supabase' }

function build(): Container {
  const fixedNow = env.MOCK_NOW ? new Date(env.MOCK_NOW) : null
  const clock: Clock = { now: () => (fixedNow ? new Date(fixedNow) : new Date()) }
  // DATA_SOURCE=supabase é rejeitado em env.ts até o adaptador existir.
  return { db: createMockDb(env.MOCK_PERSIST), clock, dataSource: 'mock' }
}

/**
 * Cache por módulo (não em globalThis): quando você salva um adaptador ou o repertório no
 * `npm run dev`, este módulo é reavaliado e passa a usar o código novo. Os dados em si
 * continuam vivos no store (adapters/mock/store.ts), então nada do que foi feito no app se perde.
 */
let cached: Container | undefined

export function container(): Container {
  return (cached ??= build())
}
