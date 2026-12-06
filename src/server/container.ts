import 'server-only'
import { env } from '@/env'
import type { Clock, Db } from './ports'
import { createMockDb } from './adapters/mock/db'

/**
 * Único ponto que conhece os adaptadores. Services e componentes recebem
 * as portas daqui, nunca importam adapters/* diretamente.
 */
type Container = { db: Db; clock: Clock; dataSource: 'mock' | 'supabase' }

const g = globalThis as unknown as { __portalContainer?: Container }

function build(): Container {
  const fixedNow = env.MOCK_NOW ? new Date(env.MOCK_NOW) : null
  const clock: Clock = { now: () => (fixedNow ? new Date(fixedNow) : new Date()) }
  // DATA_SOURCE=supabase é rejeitado em env.ts até o adaptador existir.
  return { db: createMockDb(env.MOCK_PERSIST), clock, dataSource: 'mock' }
}

export function container(): Container {
  return (g.__portalContainer ??= build())
}
