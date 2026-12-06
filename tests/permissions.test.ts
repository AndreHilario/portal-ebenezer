import { describe, expect, it } from 'vitest'
import { can, type Actor } from '@/server/domain/permissions'
import type { Person, RoleAssignment } from '@/server/domain/types'

const person: Person = {
  id: 'p1', tenantId: 't', name: 'Ana', icsToken: 'x', status: 'active',
  reminders: { dayBefore: true, hoursBefore: true }, createdAt: '',
}
const role = (r: Partial<RoleAssignment>): RoleAssignment => ({ id: 'r', tenantId: 't', personId: 'p1', role: 'ministry_leader', ...r })

const superadmin: Actor = { kind: 'superadmin', name: 'André', email: 'a@b.c' }
const admin: Actor = { kind: 'person', person, roles: [role({ role: 'church_admin' })] }
const leaderLouvor: Actor = { kind: 'person', person, roles: [role({ ministryId: 'louvor' })] }
const member: Actor = { kind: 'person', person, roles: [] }

describe('can()', () => {
  it('anônimo não pode nada', () => {
    expect(can(null, 'admin.access')).toBe(false)
    expect(can(null, 'schedule.edit', { ministryId: 'louvor' })).toBe(false)
  })

  it('super admin pode tudo, inclusive a plataforma', () => {
    expect(can(superadmin, 'platform.access')).toBe(true)
    expect(can(superadmin, 'people.manage')).toBe(true)
    expect(can(superadmin, 'schedule.publish', { ministryId: 'ebd' })).toBe(true)
  })

  it('admin da igreja pode tudo menos a plataforma', () => {
    expect(can(admin, 'platform.access')).toBe(false)
    expect(can(admin, 'roles.manage')).toBe(true)
    expect(can(admin, 'schedule.edit', { ministryId: 'qualquer' })).toBe(true)
  })

  it('líder só edita o próprio ministério', () => {
    expect(can(leaderLouvor, 'admin.access')).toBe(true)
    expect(can(leaderLouvor, 'schedule.edit', { ministryId: 'louvor' })).toBe(true)
    expect(can(leaderLouvor, 'schedule.publish', { ministryId: 'louvor' })).toBe(true)
    expect(can(leaderLouvor, 'schedule.edit', { ministryId: 'ebd' })).toBe(false)
    expect(can(leaderLouvor, 'ministry.edit', { ministryId: 'ebd' })).toBe(false)
    expect(can(leaderLouvor, 'announcement.send', { ministryId: 'louvor' })).toBe(true)
    expect(can(leaderLouvor, 'announcement.send')).toBe(false) // aviso para toda a igreja
  })

  it('líder não gerencia papéis, site nem aparência', () => {
    for (const a of ['people.manage', 'roles.manage', 'site.edit', 'theme.edit', 'ministry.create', 'contact.read'] as const) {
      expect(can(leaderLouvor, a)).toBe(false)
    }
  })

  it('membro comum não acessa o admin', () => {
    expect(can(member, 'admin.access')).toBe(false)
    expect(can(member, 'people.view')).toBe(false)
    expect(can(member, 'schedule.edit', { ministryId: 'louvor' })).toBe(false)
  })
})
