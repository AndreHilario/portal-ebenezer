'use server'

import { revalidatePath } from 'next/cache'
import { done, fail, type ActionResult } from '@/server/services/base'
import { reviewSuggestion, suggestSong, suggestionInput } from '@/server/services/spaces'
import { zodErrors } from '@/server/zod-errors'

export async function suggestSongAction(slug: string, _p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const opt = (k: string) => String(form.get(k) ?? '').trim() || undefined
  const parsed = suggestionInput.safeParse({
    songId: opt('songId'),
    title: String(form.get('title') ?? ''),
    link: opt('link'),
    forDate: opt('forDate'),
    note: opt('note'),
  })
  if (!parsed.success) return fail('Confira os campos.', zodErrors(parsed.error))
  try {
    await suggestSong(slug, parsed.data)
  } catch {
    return fail('Não deu para enviar agora. Tente de novo em instantes.')
  }
  revalidatePath(`/app/ministerio/${slug}`)
  return done('Obrigado! O líder vai ver sua sugestão.')
}

export async function reviewSuggestionAction(id: string, status: 'accepted' | 'declined', slug: string) {
  await reviewSuggestion(id, status)
  revalidatePath(`/app/ministerio/${slug}`)
}
