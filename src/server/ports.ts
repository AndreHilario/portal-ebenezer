import type { ID, Tables, TableName, Tenant } from './domain/types'

/**
 * Porta de dados. Toda operação é escopada por tenant: o adaptador DEVE
 * garantir que nenhum registro de outro tenant seja lido ou alterado
 * (no Supabase, via RLS; no mock, via filtro obrigatório).
 */
export interface Db {
  tenants: {
    bySlug(slug: string): Promise<Tenant | null>
    byId(id: ID): Promise<Tenant | null>
    list(): Promise<Tenant[]>
    update(id: ID, patch: Partial<Omit<Tenant, 'id'>>): Promise<Tenant>
  }
  list<T extends TableName>(tenantId: ID, table: T, where?: (row: Tables[T]) => boolean): Promise<Tables[T][]>
  get<T extends TableName>(tenantId: ID, table: T, id: ID): Promise<Tables[T] | null>
  find<T extends TableName>(tenantId: ID, table: T, where: (row: Tables[T]) => boolean): Promise<Tables[T] | null>
  insert<T extends TableName>(tenantId: ID, table: T, row: Omit<Tables[T], 'id' | 'tenantId'> & { id?: ID }): Promise<Tables[T]>
  update<T extends TableName>(tenantId: ID, table: T, id: ID, patch: Partial<Omit<Tables[T], 'id' | 'tenantId'>>): Promise<Tables[T]>
  remove<T extends TableName>(tenantId: ID, table: T, id: ID): Promise<void>
  removeWhere<T extends TableName>(tenantId: ID, table: T, where: (row: Tables[T]) => boolean): Promise<number>
  /** Busca global de pessoa por e-mail (login) – retorna também o tenant. */
  findPersonByEmail(tenantId: ID, email: string): Promise<Tables['people'] | null>
  /** Busca de token de .ics/convite sem sessão. */
  findPersonByToken(kind: 'ics' | 'invite', token: string): Promise<Tables['people'] | null>
}

export interface Clock {
  now(): Date
}
