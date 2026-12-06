import { randomUUID } from 'node:crypto'
import type { StoreData } from '@/server/adapters/mock/store'
import { hashPassword } from '@/server/auth/crypto'

/** Senha de todas as personas de demonstração (só existem no modo mock). */
export const DEMO_PASSWORD = 'demo1234'

export type Persona = {
  personId: string
  email: string
  title: string
  description: string
  leaderOf?: string
}

/** Contas prontas para testar o app sem ser admin. E-mails fictícios (.demo). */
export const PERSONAS: Persona[] = [
  { personId: 'p-miguel', email: 'miguel@ipe.demo', title: 'Miguel', description: 'Membro do Louvor (violão e som)' },
  { personId: 'p-tiago', email: 'tiago@ipe.demo', title: 'Tiago', description: 'Membro do Louvor e dos Diáconos' },
  { personId: 'p-pedro', email: 'pedro@ipe.demo', title: 'Pedro', description: 'Líder do Louvor (monta a escala)', leaderOf: 'm-louvor' },
]

/**
 * Dá login às personas. Idempotente: só mexe em quem ainda não tem e-mail nem senha,
 * para não desfazer o que você alterou no mock (ex.: trocou a senha ou tirou o papel).
 */
export function applyPersonas(data: StoreData): boolean {
  let changed = false
  for (const persona of PERSONAS) {
    const p = data.people.find((x) => x.id === persona.personId)
    if (!p || p.email || p.passwordHash) continue
    if (data.people.some((x) => x.email === persona.email)) continue
    p.email = persona.email
    p.passwordHash = hashPassword(DEMO_PASSWORD)
    p.inviteToken = undefined
    if (persona.leaderOf && !data.roles.some((r) => r.personId === p.id && r.role === 'ministry_leader' && r.ministryId === persona.leaderOf)) {
      data.roles.push({ id: `r-${randomUUID().slice(0, 8)}`, tenantId: p.tenantId, personId: p.id, role: 'ministry_leader', ministryId: persona.leaderOf })
    }
    changed = true
  }
  return changed
}
