'use server'

import { contactInput, submitContact } from '@/server/services/content'
import { done, fail, type ActionResult } from '@/server/services/base'
import { zodErrors } from '@/server/zod-errors'

export async function sendContact(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = contactInput.safeParse({
    kind: form.get('kind'),
    name: form.get('name'),
    contact: form.get('contact') ?? '',
    message: form.get('message'),
    isPrivate: form.get('isPrivate') === 'on',
    consent: form.get('consent') === 'on',
  })
  if (!parsed.success) return fail('Confira os campos destacados.', zodErrors(parsed.error))
  await submitContact(parsed.data)
  return done('Recebemos sua mensagem. Obrigado! 🙏')
}
