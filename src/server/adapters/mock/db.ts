import 'server-only'
import { randomUUID } from 'node:crypto'
import type { Db } from '@/server/ports'
import type { ID, Tables, TableName } from '@/server/domain/types'
import { getStore, saveStore } from './store'

/**
 * Adaptador mock da porta Db. Reproduz o que a RLS faria no Postgres:
 * toda leitura e escrita é filtrada pelo tenant_id informado, e um registro
 * de outro tenant é tratado como inexistente.
 */
export function createMockDb(persist: 'memory' | 'file'): Db {
  const store = () => getStore(persist)
  const rows = <T extends TableName>(t: T) => store()[t] as Tables[T][]
  const clone = <X>(x: X): X => structuredClone(x)

  function own<T extends TableName>(tenantId: ID, t: T, id: ID) {
    const row = rows(t).find((r) => r.id === id && r.tenantId === tenantId)
    if (!row) throw new Error(`Registro não encontrado: ${t}/${id}`)
    return row
  }

  return {
    tenants: {
      async bySlug(slug) {
        return clone(store().tenants.find((t) => t.slug === slug) ?? null)
      },
      async byId(id) {
        return clone(store().tenants.find((t) => t.id === id) ?? null)
      },
      async list() {
        return clone(store().tenants)
      },
      async update(id, patch) {
        const t = store().tenants.find((x) => x.id === id)
        if (!t) throw new Error('Tenant não encontrado')
        Object.assign(t, patch, { id })
        saveStore()
        return clone(t)
      },
    },

    async list(tenantId, t, where) {
      return clone(rows(t).filter((r) => r.tenantId === tenantId && (!where || where(r))))
    },

    async get(tenantId, t, id) {
      return clone(rows(t).find((r) => r.id === id && r.tenantId === tenantId) ?? null)
    },

    async find(tenantId, t, where) {
      return clone(rows(t).find((r) => r.tenantId === tenantId && where(r)) ?? null)
    },

    async insert(tenantId, t, row) {
      const rec = { ...clone(row), id: row.id ?? randomUUID(), tenantId } as unknown as Tables[typeof t]
      rows(t).push(rec)
      saveStore()
      return clone(rec)
    },

    async update(tenantId, t, id, patch) {
      const rec = own(tenantId, t, id)
      Object.assign(rec, clone(patch), { id, tenantId })
      saveStore()
      return clone(rec)
    },

    async remove(tenantId, t, id) {
      const list = rows(t)
      const i = list.findIndex((r) => r.id === id && r.tenantId === tenantId)
      if (i >= 0) list.splice(i, 1)
      saveStore()
    },

    async removeWhere(tenantId, t, where) {
      const list = rows(t)
      let n = 0
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].tenantId === tenantId && where(list[i])) {
          list.splice(i, 1)
          n++
        }
      }
      if (n) saveStore()
      return n
    },

    async findPersonByEmail(tenantId, email) {
      const e = email.trim().toLowerCase()
      return clone(rows('people').find((p) => p.tenantId === tenantId && p.email?.toLowerCase() === e) ?? null)
    },

    async findPersonByToken(kind, token) {
      if (!token) return null
      const p = rows('people').find((x) => (kind === 'ics' ? x.icsToken === token : x.inviteToken === token))
      return clone(p ?? null)
    },
  }
}
