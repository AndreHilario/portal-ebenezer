import type { ID, Person, RoleAssignment } from './types'

export type Actor =
  | { kind: 'superadmin'; name: string; email: string }
  | { kind: 'person'; person: Person; roles: RoleAssignment[] }

export type Action =
  | 'admin.access' // ver a área administrativa
  | 'people.view'
  | 'people.manage' // criar/editar qualquer pessoa, papéis
  | 'people.link' // vincular pessoa a um ministério (escopo)
  | 'roles.manage'
  | 'ministry.create'
  | 'ministry.edit' // salas, funções, modelo de escala (escopo)
  | 'schedule.edit' // escopo
  | 'schedule.publish' // escopo
  | 'announcement.send' // escopo (sem escopo = todos)
  | 'site.edit'
  | 'theme.edit'
  | 'contact.read'
  | 'platform.access'

export type Scope = { ministryId?: ID }

const ADMIN_ONLY: Action[] = ['people.manage', 'roles.manage', 'ministry.create', 'site.edit', 'theme.edit', 'contact.read']
const LEADER_SCOPED: Action[] = ['people.link', 'ministry.edit', 'schedule.edit', 'schedule.publish', 'announcement.send']

export function isChurchAdmin(actor: Actor | null): boolean {
  if (!actor) return false
  if (actor.kind === 'superadmin') return true
  return actor.roles.some((r) => r.role === 'church_admin')
}

export function ledMinistryIds(actor: Actor | null): ID[] {
  if (!actor || actor.kind !== 'person') return []
  return actor.roles.filter((r) => r.role === 'ministry_leader' && r.ministryId).map((r) => r.ministryId!)
}

export function can(actor: Actor | null, action: Action, scope: Scope = {}): boolean {
  if (!actor) return false
  if (action === 'platform.access') return actor.kind === 'superadmin'
  if (isChurchAdmin(actor)) return true

  const led = ledMinistryIds(actor)
  if (action === 'admin.access' || action === 'people.view') return led.length > 0
  if (ADMIN_ONLY.includes(action)) return false
  if (LEADER_SCOPED.includes(action)) {
    // sem escopo: líder pode "algum" (ex.: abrir a lista); com escopo, só o dele
    if (!scope.ministryId) return action !== 'announcement.send' ? led.length > 0 : false
    return led.includes(scope.ministryId)
  }
  return false
}

export class ForbiddenError extends Error {
  constructor(action: Action | (string & {})) {
    super(`Sem permissão para: ${action}`)
    this.name = 'ForbiddenError'
  }
}

export function assertCan(actor: Actor | null, action: Action, scope: Scope = {}): asserts actor is Actor {
  if (!can(actor, action, scope)) throw new ForbiddenError(action)
}

export function actorName(actor: Actor): string {
  return actor.kind === 'superadmin' ? actor.name : actor.person.name
}

/**
 * Espaço do ministério (repertório, cifras): quem serve nele (vínculo), quem lidera
 * e a administração da igreja. O super admin entra para dar suporte.
 */
export function canUseMinistrySpace(actor: Actor | null, ministryId: ID, linkedMinistryIds: ID[]): boolean {
  if (!actor) return false
  if (actor.kind === 'superadmin' || isChurchAdmin(actor)) return true
  return linkedMinistryIds.includes(ministryId) || ledMinistryIds(actor).includes(ministryId)
}
