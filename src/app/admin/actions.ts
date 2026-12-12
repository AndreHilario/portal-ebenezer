'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { done, fail, type ActionResult } from '@/server/services/base'
import { zodErrors } from '@/server/zod-errors'
import * as people from '@/server/services/people'
import * as ministries from '@/server/services/ministries'
import * as schedules from '@/server/services/schedules'
import * as content from '@/server/services/content'
import type { RowDef } from '@/server/domain/types'

const refresh = () => revalidatePath('/', 'layout')

async function attempt(fn: () => Promise<unknown>, okMessage?: string): Promise<ActionResult> {
  try {
    await fn()
    refresh()
    return done(okMessage)
  } catch (e) {
    return fail((e as Error).message)
  }
}

/* ============================ pessoas ============================ */
function readPerson(form: FormData) {
  return people.personInput.safeParse({
    name: form.get('name'),
    email: form.get('email') ?? '',
    phone: form.get('phone') ?? '',
    password: form.get('password') ?? '',
  })
}

export async function createPersonAction(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = readPerson(form)
  if (!parsed.success) return fail('Confira os campos.', zodErrors(parsed.error))
  let id = ''
  const r = await attempt(async () => {
    id = (await people.createPerson(parsed.data)).id
  })
  if (!r.ok) return r
  redirect(`/admin/pessoas/${id}?criado=1`)
}

export async function updatePersonAction(id: string, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = readPerson(form)
  if (!parsed.success) return fail('Confira os campos.', zodErrors(parsed.error))
  const status = form.get('status') === 'inactive' ? 'inactive' : 'active'
  return attempt(() => people.updatePerson(id, { ...parsed.data, status }), 'Dados salvos.')
}

export async function setRolesAction(id: string, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    () => people.setRoles(id, { admin: form.get('admin') === 'on', leaderOf: form.getAll('leaderOf').map(String) }),
    'Papéis atualizados.',
  )
}

export async function setLinksAction(personId: string, ministryId: string, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  // campos: fn:<categoryId|_>:<functionId> = on
  const entries = new Map<string, string[]>()
  for (const [k] of form.entries()) {
    const m = k.match(/^fn:([^:]+):(.+)$/)
    if (!m) continue
    entries.set(m[1], [...(entries.get(m[1]) ?? []), m[2]])
  }
  const list = [...entries].map(([cat, fns]) => ({ categoryId: cat === '_' ? undefined : cat, functionIds: fns }))
  return attempt(() => people.setMinistryLinks(personId, ministryId, list), 'Vínculos salvos.')
}

export async function regenerateInviteAction(id: string) {
  await people.regenerateInvite(id)
  refresh()
}

export async function deletePersonAction(id: string) {
  await people.deletePerson(id)
  refresh()
  redirect('/admin/pessoas')
}

/* ============================ ministérios ============================ */
export async function saveSpaceAction(id: string, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = ministries.spaceInput.safeParse({
    enabled: form.get('spaceEnabled') === 'on',
    repertoire: form.get('spaceRepertoire') === 'on',
    resources: [0, 1, 2].map((i) => ({ label: String(form.get(`resLabel${i}`) ?? ''), url: String(form.get(`resUrl${i}`) ?? '') })),
  })
  if (!parsed.success) return fail('Confira os links.', zodErrors(parsed.error))
  const r = await attempt(() => ministries.saveSpace(id, parsed.data), 'Espaço salvo.')
  revalidatePath(`/admin/ministerios/${id}`)
  return r
}

export async function saveMinistryAction(id: string | null, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = ministries.ministryInput.safeParse({
    name: form.get('name'),
    description: form.get('description') ?? '',
    color: form.get('color'),
    columnMode: form.get('columnMode'),
  })
  if (!parsed.success) return fail('Confira os campos.', zodErrors(parsed.error))
  if (id) return attempt(() => ministries.updateMinistry(id, parsed.data), 'Ministério salvo.')
  let newId = ''
  const r = await attempt(async () => {
    newId = (await ministries.createMinistry(parsed.data)).id
  })
  if (!r.ok) return r
  redirect(`/admin/ministerios/${newId}`)
}

export async function addCategoryAction(ministryId: string, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = ministries.categoryInput.safeParse({
    name: form.get('name'),
    description: form.get('description') ?? '',
    capacity: form.get('capacity') || undefined,
    allowsGuests: form.get('allowsGuests') === 'on',
  })
  if (!parsed.success) return fail('Confira os campos.', zodErrors(parsed.error))
  return attempt(() => ministries.addCategory(ministryId, parsed.data), 'Sala/equipe criada.')
}

export async function updateCategoryAction(ministryId: string, id: string, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = ministries.categoryInput.safeParse({
    name: form.get('name'),
    description: form.get('description') ?? '',
    capacity: form.get('capacity') || undefined,
    allowsGuests: form.get('allowsGuests') === 'on',
  })
  if (!parsed.success) return fail('Confira os campos.', zodErrors(parsed.error))
  return attempt(() => ministries.updateCategory(ministryId, id, parsed.data), 'Salvo.')
}

export async function archiveCategoryAction(ministryId: string, id: string) {
  await ministries.archiveCategory(ministryId, id)
  refresh()
}

export async function addFunctionAction(ministryId: string, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const name = String(form.get('name') ?? '').trim()
  if (name.length < 2) return fail('Informe o nome da função.')
  return attempt(() => ministries.addFunction(ministryId, name), 'Função criada.')
}

export async function removeFunctionAction(ministryId: string, functionId: string): Promise<ActionResult> {
  return attempt(() => ministries.removeFunction(ministryId, functionId))
}

export async function saveTemplateAction(ministryId: string, rows: RowDef[]): Promise<ActionResult> {
  const schema = z.array(ministries.rowInput.extend({ id: z.string().min(1), categoryId: z.string().optional() }))
  const parsed = schema.safeParse(rows)
  if (!parsed.success) return fail('Linhas inválidas: ' + parsed.error.issues[0]?.message)
  return attempt(() => ministries.saveRowTemplate(ministryId, parsed.data as RowDef[]), 'Modelo salvo. Vale para as próximas escalas criadas.')
}

/* ============================ escalas ============================ */
export async function createScheduleAction(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ministryId = String(form.get('ministryId') ?? '')
  const month = String(form.get('month') ?? '')
  const duplicateFrom = String(form.get('duplicateFrom') ?? '') || undefined
  if (!ministryId || !/^\d{4}-\d{2}$/.test(month)) return fail('Escolha o ministério e o mês.')
  let id = ''
  const r = await attempt(async () => {
    id = (await schedules.createSchedule(ministryId, month, duplicateFrom)).id
  })
  if (!r.ok) return r
  redirect(`/admin/escalas/${id}`)
}

export async function setCellAction(scheduleId: string, rowId: string, columnId: string, values: { personId?: string; text?: string }[]): Promise<ActionResult> {
  return attempt(() => schedules.setCellValues(scheduleId, rowId, columnId, values))
}

export async function setColumnNoteAction(scheduleId: string, columnId: string, note: string): Promise<ActionResult> {
  return attempt(() => schedules.setColumnNote(scheduleId, columnId, note))
}

export async function addColumnAction(scheduleId: string, date: string, endDate?: string): Promise<ActionResult> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('Data inválida')
  return attempt(() => schedules.addColumn(scheduleId, date, endDate))
}

export async function removeColumnAction(scheduleId: string, columnId: string): Promise<ActionResult> {
  return attempt(() => schedules.removeColumn(scheduleId, columnId))
}

export async function setNotesAction(scheduleId: string, notes: string): Promise<ActionResult> {
  return attempt(() => schedules.setScheduleNotes(scheduleId, notes), 'Observações salvas.')
}

export async function publishAction(scheduleId: string, publish: boolean): Promise<ActionResult> {
  return attempt(
    () => schedules.publishSchedule(scheduleId, publish),
    publish ? 'Escala publicada. Os escalados foram notificados no app.' : 'Escala voltou para rascunho.',
  )
}

export async function deleteScheduleAction(scheduleId: string) {
  await schedules.deleteSchedule(scheduleId)
  refresh()
  redirect('/admin/escalas')
}

/* ============================ conteúdo ============================ */
export async function saveAnnouncementAction(id: string | null, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = content.announcementInput.safeParse({
    title: form.get('title'),
    body: form.get('body'),
    audience: form.get('audience') ?? 'all',
    isPublic: form.get('isPublic') === 'on',
    pinned: form.get('pinned') === 'on',
    expiresAt: form.get('expiresAt') ?? '',
  })
  if (!parsed.success) return fail('Confira os campos.', zodErrors(parsed.error))
  const r = await attempt(() => content.saveAnnouncement(id, parsed.data), id ? 'Aviso atualizado.' : 'Aviso enviado.')
  if (!r.ok || id) return r
  redirect('/admin/avisos?enviado=1')
}

export async function deleteAnnouncementAction(id: string) {
  await content.deleteAnnouncement(id)
  refresh()
}

export async function saveSiteAction(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const labels = form.getAll('st_label').map(String)
  const weekdays = form.getAll('st_weekday').map(String)
  const times = form.getAll('st_time').map(String)
  const repeats = form.getAll('st_repeat').map(String)
  const nths = form.getAll('st_nth').map(String)
  const notes = form.getAll('st_note').map(String)
  const topics = form.getAll('st_topic').map(String)
  const serviceTimes = labels
    .map((label, i) => ({ label: label.trim(), weekday: weekdays[i], time: times[i], repeat: repeats[i], nth: nths[i], note: notes[i], topic: topics[i] }))
    .filter((s) => s.label)
  const parsed = content.siteInput.safeParse({
    ...Object.fromEntries(
      ['name', 'shortName', 'about', 'address', 'mapsQuery', 'phone', 'whatsapp', 'email', 'instagram', 'facebook', 'youtube', 'spotify', 'morning', 'night', 'facadeUrl', 'facadeAlt', 'landmarks'].map(
        (k) => [k, String(form.get(k) ?? '')],
      ),
    ),
    serviceTimes,
  })
  if (!parsed.success) return fail('Confira os campos.', zodErrors(parsed.error))
  return attempt(() => content.saveSite(parsed.data), 'Site atualizado.')
}

export async function saveThemeAction(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const str = (k: string) => String(form.get(k) ?? '')
  const theme = content.themeInput.safeParse({
    primary: str('primary'),
    accent: str('accent'),
    alert: str('alert'),
    logoUrl: str('logoUrl'),
    bannerUrl: str('bannerUrl'),
    watermark: form.get('watermark') === 'on' ? 'stones' : 'none',
    texture: form.get('texture') === 'on' ? 'stone' : 'none',
  })
  const motto = content.mottoInput.safeParse({
    enabled: form.get('mottoEnabled') === 'on',
    text: str('mottoText'),
    reference: str('mottoReference'),
    referenceShort: str('mottoReferenceShort'),
    referenceSpoken: str('mottoReferenceSpoken'),
    bibleVersion: str('mottoBibleVersion'),
    showInExports: form.get('mottoInExports') === 'on',
    showOnLogin: form.get('mottoOnLogin') === 'on',
  })
  if (!theme.success) return fail('Confira as cores e imagens.', zodErrors(theme.error))
  if (!motto.success) return fail('Confira o versículo.', zodErrors(motto.error))
  return attempt(() => content.saveTheme(theme.data, motto.data), 'Aparência salva. Já está valendo em todas as telas.')
}

export async function markContactDoneAction(id: string) {
  await content.markContactDone(id)
  refresh()
}
