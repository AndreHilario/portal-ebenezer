'use client'

import { useActionState, useState } from 'react'
import clsx from 'clsx'
import { FieldError, FormMessage, SubmitButton } from '@/components/ui/Form'
import { sendContact } from './actions'

export function ContactForm() {
  const [state, action] = useActionState(sendContact, null)
  const [kind, setKind] = useState<'contact' | 'prayer'>('prayer')

  if (state?.ok) return <FormMessage state={state} />

  return (
    <form action={action} className="card space-y-4 p-4">
      <div role="radiogroup" aria-label="O que você quer enviar?" className="grid grid-cols-2 gap-2">
        {(
          [
            ['prayer', 'Pedido de oração'],
            ['contact', 'Mensagem'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => setKind(k)}
            className={clsx('chip justify-center', kind === k && '!border-accent !bg-accent !text-on-accent')}
          >
            {label}
          </button>
        ))}
      </div>
      <input type="hidden" name="kind" value={kind} />
      <div>
        <label className="label" htmlFor="name">Seu nome</label>
        <input id="name" name="name" className="field" autoComplete="name" required />
        <FieldError state={state} name="name" />
      </div>
      <div>
        <label className="label" htmlFor="contact">WhatsApp ou e-mail (opcional)</label>
        <input id="contact" name="contact" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="message">{kind === 'prayer' ? 'Pelo que podemos orar?' : 'Mensagem'}</label>
        <textarea id="message" name="message" rows={4} className="field" required />
        <FieldError state={state} name="message" />
      </div>
      {kind === 'prayer' && (
        <label className="flex min-h-12 items-start gap-3 text-callout">
          <input type="checkbox" name="isPrivate" className="mt-1 size-6 shrink-0 accent-[var(--accent)]" /> Pedido confidencial (só o pastor e a liderança verão)
        </label>
      )}
      <label className="flex min-h-12 items-start gap-3 text-callout">
        <input type="checkbox" name="consent" required className="mt-1 size-6 shrink-0 accent-[var(--accent)]" />
        Concordo que a igreja use estes dados apenas para responder a este contato (LGPD).
      </label>
      <FieldError state={state} name="consent" />
      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingText="Enviando…">Enviar mensagem</SubmitButton>
    </form>
  )
}
