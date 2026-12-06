'use server'

import { revalidatePath } from 'next/cache'
import { markAllRead, setReminderPrefs, toggleFavorite, toggleReminder, updateMyPhone } from '@/server/services/member'
import { done, type ActionResult } from '@/server/services/base'

export async function toggleFavoriteAction(key: string) {
  const on = await toggleFavorite(key)
  revalidatePath('/app', 'layout')
  return on
}

export async function toggleReminderAction(key: string) {
  const on = await toggleReminder(key)
  revalidatePath('/app', 'layout')
  return on
}

export async function markAllReadAction() {
  await markAllRead()
  revalidatePath('/app', 'layout')
}

export async function savePrefsAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  await setReminderPrefs({ dayBefore: form.get('dayBefore') === 'on', hoursBefore: form.get('hoursBefore') === 'on' })
  await updateMyPhone(String(form.get('phone') ?? ''))
  revalidatePath('/app/perfil')
  return done('Preferências salvas.')
}
