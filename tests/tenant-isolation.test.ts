import { beforeEach, describe, expect, it } from 'vitest'
import { createMockDb } from '@/server/adapters/mock/db'
import { getStore } from '@/server/adapters/mock/store'

/**
 * Contrato de isolamento: o adaptador mock precisa se comportar como a RLS do
 * Postgres — dados de outra igreja são invisíveis e imutáveis.
 */
describe('isolamento entre igrejas (adaptador mock)', () => {
  const db = createMockDb('memory')

  beforeEach(async () => {
    const store = getStore('memory')
    if (!store.tenants.some((t) => t.id === 'tenant-outra')) {
      store.tenants.push({ ...structuredClone(store.tenants[0]), id: 'tenant-outra', slug: 'outra', name: 'Outra Igreja' })
    }
  })

  it('não lista pessoas de outro tenant', async () => {
    const outra = await db.list('tenant-outra', 'people')
    expect(outra).toHaveLength(0)
    expect((await db.list('tenant-ipe', 'people')).length).toBeGreaterThan(30)
  })

  it('get/update/remove de registro de outro tenant falham ou não têm efeito', async () => {
    expect(await db.get('tenant-outra', 'people', 'p-miguel')).toBeNull()
    await expect(db.update('tenant-outra', 'people', 'p-miguel', { name: 'hack' })).rejects.toThrow()
    await db.remove('tenant-outra', 'people', 'p-miguel')
    expect((await db.get('tenant-ipe', 'people', 'p-miguel'))?.name).toBe('Miguel')
  })

  it('insert grava sempre com o tenant informado (ignora tenantId vindo de fora)', async () => {
    const rec = await db.insert('tenant-outra', 'favorites', { personId: 'x', key: 'k', tenantId: 'tenant-ipe' } as never)
    expect(rec.tenantId).toBe('tenant-outra')
    expect(await db.find('tenant-ipe', 'favorites', (f) => f.id === rec.id)).toBeNull()
  })

  it('e-mail de login é procurado só dentro da igreja', async () => {
    const ipe = getStore('memory').people.find((p) => p.id === 'p-carol')!
    ipe.email = 'carol@teste.com'
    expect(await db.findPersonByEmail('tenant-ipe', 'CAROL@teste.com')).not.toBeNull()
    expect(await db.findPersonByEmail('tenant-outra', 'carol@teste.com')).toBeNull()
  })

  it('dados devolvidos são cópias (mutar o retorno não altera o banco)', async () => {
    const p = (await db.get('tenant-ipe', 'people', 'p-luan'))!
    p.name = 'mudado'
    expect((await db.get('tenant-ipe', 'people', 'p-luan'))!.name).toBe('Luan')
  })
})
