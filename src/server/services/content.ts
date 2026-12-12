import 'server-only'
import { z } from 'zod'
import { assertCan, can } from '../domain/permissions'
import { buildTheme } from '../domain/theme'
import type { Announcement, ID, TenantSettings, TenantTheme } from '../domain/types'
import { audit, ctx, db, now } from './base'

/* ------------------------------ avisos ------------------------------ */
export const announcementInput = z.object({
  title: z.string().trim().min(3, 'Informe um título'),
  body: z.string().trim().min(3, 'Escreva o aviso').max(2000),
  audience: z.string(), // 'all' | ministryId
  isPublic: z.boolean(),
  pinned: z.boolean(),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('').transform(() => undefined)),
})

export async function listAnnouncements(opts: { publicOnly?: boolean; forMinistries?: ID[]; all?: boolean; today?: string } = {}) {
  const c = await ctx()
  const list = await db().list(c.tenant.id, 'announcements')
  return list
    .filter((a) => !opts.today || !a.expiresAt || a.expiresAt >= opts.today)
    .filter((a) => {
      if (opts.all) return true
      if (opts.publicOnly) return a.isPublic
      return a.audience.type === 'all' || (opts.forMinistries ?? []).includes(a.audience.ministryId)
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt))
}

export async function saveAnnouncement(id: ID | null, input: z.infer<typeof announcementInput>) {
  const c = await ctx()
  const audience: Announcement['audience'] = input.audience === 'all' ? { type: 'all' } : { type: 'ministry', ministryId: input.audience }
  assertCan(c.actor, 'announcement.send', audience.type === 'ministry' ? { ministryId: audience.ministryId } : {})
  const data = { title: input.title, body: input.body, audience, isPublic: input.isPublic, pinned: input.pinned, expiresAt: input.expiresAt }
  if (id) {
    const existing = await db().get(c.tenant.id, 'announcements', id)
    if (!existing) throw new Error('Aviso não encontrado')
    await db().update(c.tenant.id, 'announcements', id, data)
    return id
  }
  const a = await db().insert(c.tenant.id, 'announcements', { ...data, createdAt: now().toISOString() })
  // notificação in-app para o público do aviso
  const people = await db().list(c.tenant.id, 'people', (p) => p.status === 'active')
  const links = audience.type === 'ministry' ? await db().list(c.tenant.id, 'links', (l) => l.ministryId === audience.ministryId) : []
  const targets = audience.type === 'all' ? people.map((p) => p.id) : [...new Set(links.map((l) => l.personId))]
  const { notifyPeople } = await import('./member')
  await notifyPeople(c.tenant.id, targets, { title: `Aviso: ${input.title}`, body: input.body.slice(0, 140), href: '/app/avisos' })
  await audit(c, 'create', 'announcement', a.id)
  return a.id
}

export async function deleteAnnouncement(id: ID) {
  const c = await ctx()
  const a = await db().get(c.tenant.id, 'announcements', id)
  if (!a) return
  assertCan(c.actor, 'announcement.send', a.audience.type === 'ministry' ? { ministryId: a.audience.ministryId } : {})
  await db().remove(c.tenant.id, 'announcements', id)
}

/* ------------------------------ site ------------------------------ */
export const siteInput = z.object({
  name: z.string().trim().min(3),
  shortName: z.string().trim().min(2).max(30),
  about: z.string().trim().max(1500),
  address: z.string().trim().max(300),
  mapsQuery: z.string().trim().max(300),
  phone: z.string().trim().max(30),
  whatsapp: z.string().trim().max(30),
  email: z.string().trim().max(120),
  instagram: z.string().trim().max(200),
  facebook: z.string().trim().max(200),
  youtube: z.string().trim().max(200),
  spotify: z.string().trim().max(200),
  serviceTimes: z.array(
    z
      .object({
        label: z.string().trim().min(1).max(80),
        weekday: z.coerce.number().int().min(0).max(6),
        time: z.string().regex(/^\d{2}:\d{2}$/),
        repeat: z.enum(['weekly', 'monthly', 'monthly-five']).default('weekly'),
        nth: z.coerce.number().int().min(-1).max(5).refine((n) => n !== 0).default(1),
        note: z.string().trim().max(120).default(''),
        topic: z.string().trim().max(120).default(''),
      })
      // guarda só o que importa: semanal não leva "nth", campos vazios somem
      .transform(({ repeat, nth, note, topic, ...rest }) => ({
        ...rest,
        ...(repeat === 'weekly' ? {} : { repeat, nth }),
        ...(note ? { note } : {}),
        ...(topic ? { topic } : {}),
      })),
  ),
  morning: z.string().regex(/^\d{2}:\d{2}$/),
  night: z.string().regex(/^\d{2}:\d{2}$/),
  facadeUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => !v || v.startsWith('/') || v.startsWith('https://'), 'Use um caminho (/tenants/...) ou link https://'),
  facadeAlt: z.string().trim().max(400),
  landmarks: z
    .string()
    .max(1200)
    .transform((v) =>
      v
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 6),
    ),
})

export async function saveSite(input: z.infer<typeof siteInput>) {
  const c = await ctx()
  assertCan(c.actor, 'site.edit')
  const settings: TenantSettings = {
    about: input.about,
    address: input.address,
    mapsQuery: input.mapsQuery,
    phone: input.phone,
    whatsapp: input.whatsapp,
    email: input.email,
    socials: {
      instagram: input.instagram || undefined,
      facebook: input.facebook || undefined,
      youtube: input.youtube || undefined,
      spotify: input.spotify || undefined,
    },
    serviceTimes: input.serviceTimes,
    periodTimes: { morning: input.morning, night: input.night },
    arrival: input.facadeUrl
      ? { photoUrl: input.facadeUrl, photoAlt: input.facadeAlt || `Fachada da ${input.name}`, landmarks: input.landmarks }
      : undefined,
  }
  await db().tenants.update(c.tenant.id, { name: input.name, shortName: input.shortName, settings })
  await audit(c, 'update', 'site', c.tenant.id)
}

/* ------------------------------ tema e versículo ------------------------------ */
const hex = z.string().regex(/^#[0-9A-F]{6}$/i, 'Use o formato #RRGGBB').transform((v) => v.toUpperCase())

export const themeInput = z.object({
  primary: hex,
  accent: hex,
  alert: hex,
  logoUrl: z.string().trim().min(1, 'Informe o logo'),
  bannerUrl: z.string().trim().default(''),
  watermark: z.enum(['stones', 'none']),
  texture: z.enum(['stone', 'none']),
})

export const mottoInput = z.object({
  enabled: z.boolean(),
  text: z.string().trim().max(140, 'Use no máximo 140 caracteres'),
  reference: z.string().trim().max(60),
  referenceShort: z.string().trim().max(24),
  referenceSpoken: z.string().trim().max(160),
  bibleVersion: z.string().trim().max(12).optional(),
  showInExports: z.boolean(),
  showOnLogin: z.boolean(),
}).refine((m) => !m.enabled || (m.text.length >= 3 && m.reference.length >= 3), {
  message: 'Com o versículo ligado, preencha o texto e a referência', path: ['text'],
})

export async function saveTheme(theme: z.infer<typeof themeInput>, motto: z.infer<typeof mottoInput>) {
  const c = await ctx()
  assertCan(c.actor, 'theme.edit')
  const next = { ...c.tenant.theme, ...theme }
  const built = buildTheme(next)
  const failing = built.checks.filter((x) => !x.ok)
  if (failing.length) throw new Error(`Contraste insuficiente: ${failing.map((f) => `${f.pair} (${f.ratio}:1)`).join('; ')}. Escolha um tom mais escuro.`)
  const cleanMotto = {
    ...motto,
    bibleVersion: motto.bibleVersion || undefined,
    referenceShort: motto.referenceShort || motto.reference,
    referenceSpoken: motto.referenceSpoken || motto.reference,
  }
  await db().tenants.update(c.tenant.id, { theme: next, motto: cleanMotto })
  await audit(c, 'update', 'theme', c.tenant.id)
}

/* ------------------------------ contato ------------------------------ */
export const contactInput = z.object({
  kind: z.enum(['contact', 'prayer']),
  name: z.string().trim().min(2, 'Informe seu nome').max(100),
  contact: z.string().trim().max(120).default(''),
  message: z.string().trim().min(5, 'Escreva sua mensagem').max(2000),
  isPrivate: z.boolean().default(false),
  consent: z.literal(true, { message: 'É preciso concordar com o uso dos dados' }),
})

export async function submitContact(input: z.infer<typeof contactInput>) {
  const c = await ctx()
  await db().insert(c.tenant.id, 'contactRequests', {
    kind: input.kind,
    name: input.name,
    contact: input.contact,
    message: input.message,
    isPrivate: input.isPrivate,
    createdAt: now().toISOString(),
    status: 'new',
  })
}

export async function listContactRequests() {
  const c = await ctx()
  assertCan(c.actor, 'contact.read')
  return (await db().list(c.tenant.id, 'contactRequests')).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function markContactDone(id: ID) {
  const c = await ctx()
  assertCan(c.actor, 'contact.read')
  await db().update(c.tenant.id, 'contactRequests', id, { status: 'done' })
}

export async function recentAudit(limit = 50) {
  const c = await ctx()
  if (!can(c.actor, 'roles.manage')) return []
  return (await db().list(c.tenant.id, 'audit')).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit)
}
