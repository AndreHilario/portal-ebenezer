'use client'

import { useActionState } from 'react'
import { FormMessage, SubmitButton, Toggle } from '@/components/ui/Form'
import { savePrefsAction } from '../actions'

export function PrefsForm({ reminders, phone }: { reminders: { dayBefore: boolean; hoursBefore: boolean }; phone: string }) {
  const [state, action] = useActionState(savePrefsAction, null)
  return (
    <form action={action}>
      <div className="inset-group">
        <Toggle name="dayBefore" defaultChecked={reminders.dayBefore} label="1 dia antes" hint="Lembrete na véspera da escala" />
        <Toggle name="hoursBefore" defaultChecked={reminders.hoursBefore} label="2 horas antes" />
        <div className="px-4 py-3">
          <label className="label !ml-0" htmlFor="phone">WhatsApp</label>
          <input id="phone" name="phone" defaultValue={phone} inputMode="tel" placeholder="(12) 99999-9999" className="field" />
        </div>
      </div>
      <p className="mx-4 mt-1.5 text-footnote text-fg-2">
        As notificações push no celular chegam na próxima versão; por enquanto os avisos aparecem em Notificações.
      </p>
      <div className="mt-3 space-y-2">
        <FormMessage state={state} />
        <SubmitButton className="w-full">Salvar preferências</SubmitButton>
      </div>
    </form>
  )
}
