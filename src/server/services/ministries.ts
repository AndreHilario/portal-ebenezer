import 'server-only'
import { z } from 'zod'
import { assertCan } from '../domain/permissions'
import type { ID, Ministry, RowDef } from '../domain/types'
import { audit, ctx, db } from './base'

const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export async function listMinistries(): Promise<Ministry[]> {
  const c = await ctx()
  return (await db().list(c.tenant.id, 'ministries')).sort((a, b) => a.sort - b.sort)
}

export async function getMinistryBundle(id: ID) {
  const c = await ctx()
  const [ministry, categories, functions] = await Promise.all([
    db().get(c.tenant.id, 'ministries', id),
    db().list(c.tenant.id, 'categories', (x) => x.ministryId === id && !x.archived),
    db().list(c.tenant.id, 'functions', (x) => x.ministryId === id),
  ])
  if (!ministry) return null
  return {
    ministry,
    categories: categories.sort((a, b) => a.sort - b.sort),
    functions: functions.sort((a, b) => a.sort - b.sort),
  }
}

export const ministryInput = z.object({
  name: z.string().trim().min(2, 'Informe o nome'),
  description: z.string().trim().max(300).default(''),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida'),
  columnMode: z.enum(['sundays', 'weeks']),
})

export async function createMinistry(input: z.infer<typeof ministryInput>) {
  const c = await ctx()
  assertCan(c.actor, 'ministry.create')
  const all = await db().list(c.tenant.id, 'ministries')
  const m = await db().insert(c.tenant.id, 'ministries', {
    ...input,
    slug: slugify(input.name),
    icon: 'users',
    sort: all.length,
    rowTemplate: [],
  })
  await audit(c, 'create', 'ministry', m.id)
  return m
}

export async function updateMinistry(id: ID, input: z.infer<typeof ministryInput>) {
  const c = await ctx()
  assertCan(c.actor, 'ministry.edit', { ministryId: id })
  await db().update(c.tenant.id, 'ministries', id, { ...input })
  await audit(c, 'update', 'ministry', id)
}

/* ---- espaço do ministério ---- */
const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^https:\/\//.test(v), 'Use um link que comece com https://')

export const spaceInput = z.object({
  enabled: z.boolean(),
  repertoire: z.boolean(),
  resources: z
    .array(z.object({ label: z.string().trim().max(60), url: httpUrl }))
    .max(4)
    .transform((list) => list.filter((r) => r.url)),
})

export async function saveSpace(id: ID, input: z.infer<typeof spaceInput>) {
  const c = await ctx()
  assertCan(c.actor, 'ministry.edit', { ministryId: id })
  const space: Ministry['space'] = {
    enabled: input.enabled,
    repertoire: input.repertoire,
    resources: input.resources.map((r, i) => ({
      id: `res-${i + 1}`,
      label: r.label || 'Materiais',
      url: r.url,
      kind: /drive\.google\.com\/drive\/(u\/\d+\/)?folders\//.test(r.url) ? 'drive-folder' : 'link',
    })),
  }
  await db().update(c.tenant.id, 'ministries', id, { space })
  await audit(c, 'update', 'ministry.space', id)
}

/* ---- funções ---- */
export async function addFunction(ministryId: ID, name: string) {
  const c = await ctx()
  assertCan(c.actor, 'ministry.edit', { ministryId })
  const existing = await db().list(c.tenant.id, 'functions', (f) => f.ministryId === ministryId)
  return db().insert(c.tenant.id, 'functions', { ministryId, name: name.trim(), sort: existing.length })
}

export async function removeFunction(ministryId: ID, functionId: ID) {
  const c = await ctx()
  assertCan(c.actor, 'ministry.edit', { ministryId })
  const m = await db().get(c.tenant.id, 'ministries', ministryId)
  if (m?.rowTemplate.some((r) => r.functionId === functionId)) {
    throw new Error('Esta função é usada no modelo da escala. Remova a linha do modelo antes.')
  }
  await db().remove(c.tenant.id, 'functions', functionId)
  const links = await db().list(c.tenant.id, 'links', (l) => l.functionIds.includes(functionId))
  for (const l of links) await db().update(c.tenant.id, 'links', l.id, { functionIds: l.functionIds.filter((f) => f !== functionId) })
}

/* ---- categorias / salas ---- */
export const categoryInput = z.object({
  name: z.string().trim().min(2, 'Informe o nome'),
  description: z.string().trim().max(200).default(''),
  capacity: z.coerce.number().int().min(0).max(50).optional(),
  allowsGuests: z.boolean().default(false),
})

/**
 * Cria uma sala/equipe. Se o ministério monta escala por sala (EBD), uma linha
 * nova entra no modelo da escala, para os próximos meses.
 */
export async function addCategory(ministryId: ID, input: z.infer<typeof categoryInput>) {
  const c = await ctx()
  assertCan(c.actor, 'ministry.edit', { ministryId })
  const t = c.tenant.id
  const existing = await db().list(t, 'categories', (x) => x.ministryId === ministryId)
  const cat = await db().insert(t, 'categories', { ministryId, ...input, sort: existing.length, archived: false })
  const m = await db().get(t, 'ministries', ministryId)
  if (m && m.rowTemplate.some((r) => r.categoryId)) {
    const sample = m.rowTemplate.find((r) => r.categoryId)!
    const row: RowDef = {
      id: `sala-${cat.id}`,
      label: cat.name,
      kind: 'person',
      qty: 1,
      period: sample.period,
      functionId: sample.functionId,
      categoryId: cat.id,
      allowsGuests: cat.allowsGuests,
    }
    await db().update(t, 'ministries', ministryId, { rowTemplate: [...m.rowTemplate, row] })
  }
  await audit(c, 'create', 'category', cat.id)
  return cat
}

export async function updateCategory(ministryId: ID, id: ID, input: z.infer<typeof categoryInput>) {
  const c = await ctx()
  assertCan(c.actor, 'ministry.edit', { ministryId })
  await db().update(c.tenant.id, 'categories', id, input)
  const m = await db().get(c.tenant.id, 'ministries', ministryId)
  if (m) {
    await db().update(c.tenant.id, 'ministries', ministryId, {
      rowTemplate: m.rowTemplate.map((r) =>
        r.categoryId === id ? { ...r, label: input.name, allowsGuests: input.allowsGuests } : r,
      ),
    })
  }
}

export async function archiveCategory(ministryId: ID, id: ID) {
  const c = await ctx()
  assertCan(c.actor, 'ministry.edit', { ministryId })
  await db().update(c.tenant.id, 'categories', id, { archived: true })
  const m = await db().get(c.tenant.id, 'ministries', ministryId)
  if (m) await db().update(c.tenant.id, 'ministries', ministryId, { rowTemplate: m.rowTemplate.filter((r) => r.categoryId !== id) })
}

/* ---- modelo da escala (linhas) ---- */
export const rowInput = z.object({
  label: z.string().trim().min(1, 'Informe o rótulo'),
  kind: z.enum(['person', 'text']),
  qty: z.coerce.number().int().min(1).max(10),
  period: z.enum(['morning', 'night', 'week', 'day']),
  functionId: z.string().optional(),
  allowsGuests: z.boolean().default(false),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
})

export async function saveRowTemplate(ministryId: ID, rows: RowDef[]) {
  const c = await ctx()
  assertCan(c.actor, 'ministry.edit', { ministryId })
  await db().update(c.tenant.id, 'ministries', ministryId, { rowTemplate: rows })
  await audit(c, 'template', 'ministry', ministryId)
}
