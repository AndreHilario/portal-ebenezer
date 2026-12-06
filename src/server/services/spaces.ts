import 'server-only'
import { z } from 'zod'
import { longDate } from '../domain/dates'
import { matchSong } from '../domain/music'
import { ForbiddenError, can, canUseMinistrySpace, type Actor } from '../domain/permissions'
import type { ID, Ministry, Schedule, Song, SongSuggestion } from '../domain/types'
import { audit, ctx, db, now } from './base'
import { notifyPeople } from './member'
import { listSchedules } from './schedules'

async function linkedMinistryIds(tenantId: ID, personId?: ID): Promise<ID[]> {
  if (!personId) return []
  const links = await db().list(tenantId, 'links', (l) => l.personId === personId)
  return [...new Set(links.map((l) => l.ministryId))]
}

/** Espaços de ministério que a pessoa pode abrir (para o Início e o Perfil). */
export async function mySpaces(): Promise<Ministry[]> {
  const c = await ctx()
  const linked = await linkedMinistryIds(c.tenant.id, c.actor?.kind === 'person' ? c.actor.person.id : undefined)
  const ministries = await db().list(c.tenant.id, 'ministries', (m) => !!m.space?.enabled)
  return ministries.filter((m) => canUseMinistrySpace(c.actor, m.id, linked)).sort((a, b) => a.sort - b.sort)
}

export type SpaceBundle = { ministry: Ministry; songs: Song[]; schedules: Schedule[] }

/**
 * Tudo do espaço de um ministério: catálogo e escalas publicadas (para setlist e histórico).
 * Sem permissão (não serve no ministério), devolve null: a página mostra "não encontrada".
 */
export async function getSpace(slug: string): Promise<SpaceBundle | null> {
  const c = await ctx()
  const ministry = await db().find(c.tenant.id, 'ministries', (m) => m.slug === slug)
  if (!ministry?.space?.enabled) return null
  const linked = await linkedMinistryIds(c.tenant.id, c.actor?.kind === 'person' ? c.actor.person.id : undefined)
  if (!canUseMinistrySpace(c.actor, ministry.id, linked)) return null
  const [songs, schedules] = await Promise.all([
    ministry.space.repertoire ? db().list(c.tenant.id, 'songs', (s) => s.ministryId === ministry.id) : Promise.resolve([]),
    listSchedules({ ministryId: ministry.id }),
  ])
  return {
    ministry,
    songs: songs.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')),
    schedules: schedules.filter((s) => s.status === 'published').sort((a, b) => a.month.localeCompare(b.month)),
  }
}

/* ------------------------------------------------------------ sugestões */
export const suggestionInput = z.object({
  songId: z.string().trim().max(80).optional(),
  title: z.string().trim().min(2, 'Diga o nome da música').max(120),
  link: z
    .string()
    .trim()
    .max(300)
    .refine((v) => !v || /^https:\/\//.test(v), 'Use um link que comece com https://')
    .optional(),
  forDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  note: z.string().trim().max(300).optional(),
})

export const canReview = (actor: Actor | null, ministryId: ID) => can(actor, 'schedule.edit', { ministryId })

/** Quem serve no ministério sugere uma música; o líder recebe um aviso. */
export async function suggestSong(slug: string, input: z.infer<typeof suggestionInput>) {
  const c = await ctx()
  const space = await getSpace(slug)
  if (!space || c.actor?.kind !== 'person') throw new ForbiddenError('ministry.space')
  const me = c.actor.person
  const song = (input.songId && space.songs.find((s) => s.id === input.songId)) || matchSong(input.title, space.songs)
  const row = await db().insert(c.tenant.id, 'songSuggestions', {
    ministryId: space.ministry.id,
    personId: me.id,
    songId: song?.id,
    title: song?.title ?? input.title,
    link: input.link || undefined,
    forDate: input.forDate,
    note: input.note || undefined,
    status: 'new',
    createdAt: now().toISOString(),
  })
  // avisa a liderança do ministério (ou a administração, se não houver líder)
  const roles = await db().list(c.tenant.id, 'roles', (r) => (r.role === 'ministry_leader' && r.ministryId === space.ministry.id) || r.role === 'church_admin')
  const leaders = roles.filter((r) => r.role === 'ministry_leader').map((r) => r.personId)
  const to = (leaders.length ? leaders : roles.map((r) => r.personId)).filter((id) => id !== me.id)
  await notifyPeople(c.tenant.id, [...new Set(to)], {
    title: `Sugestão de música: ${row.title}`,
    body: `${me.name.split(' ')[0]} sugeriu${input.forDate ? ` para ${longDate(input.forDate).toLowerCase()}` : ''}.${row.note ? ` “${row.note}”` : ''}`,
    href: `/app/ministerio/${slug}#sugestoes`,
  })
  await audit(c, 'create', 'song.suggestion', row.id)
  return row
}

export type SuggestionView = SongSuggestion & { personName: string; mine: boolean }

/** Líder vê as da equipe; cada pessoa vê as próprias. */
export async function listSuggestions(ministryId: ID): Promise<{ review: boolean; items: SuggestionView[] }> {
  const c = await ctx()
  const review = canReview(c.actor, ministryId)
  const meId = c.actor?.kind === 'person' ? c.actor.person.id : undefined
  const [rows, people] = await Promise.all([
    db().list(c.tenant.id, 'songSuggestions', (s) => s.ministryId === ministryId && (review || s.personId === meId)),
    db().list(c.tenant.id, 'people'),
  ])
  const names = new Map(people.map((p) => [p.id, p.name]))
  return {
    review,
    items: rows
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((s) => ({ ...s, personName: names.get(s.personId) ?? 'Alguém', mine: s.personId === meId })),
  }
}

export async function reviewSuggestion(id: ID, status: 'accepted' | 'declined') {
  const c = await ctx()
  const s = await db().get(c.tenant.id, 'songSuggestions', id)
  if (!s) throw new ForbiddenError('schedule.edit')
  if (!canReview(c.actor, s.ministryId)) throw new ForbiddenError('schedule.edit')
  await db().update(c.tenant.id, 'songSuggestions', id, { status })
  if (status === 'accepted') {
    const m = await db().get(c.tenant.id, 'ministries', s.ministryId)
    await notifyPeople(c.tenant.id, [s.personId], {
      title: `Sua sugestão vai entrar no repertório 🙌`,
      body: `“${s.title}”${s.forDate ? ` · ${longDate(s.forDate).toLowerCase()}` : ''}. Obrigado por sugerir!`,
      href: m ? `/app/ministerio/${m.slug}` : undefined,
    })
  }
  await audit(c, status, 'song.suggestion', id)
}
