'use client'

import { useActionState, useState } from 'react'
import { FormMessage, SubmitButton } from '@/components/ui/Form'
import { createScheduleAction } from '../actions'

type Prev = { id: string; ministryId: string; month: string; label: string }

export function NewScheduleForm({ ministries, defaultMonth, previous }: { ministries: { id: string; name: string }[]; defaultMonth: string; previous: Prev[] }) {
  const [state, action] = useActionState(createScheduleAction, null)
  const [ministryId, setMinistryId] = useState(ministries[0]?.id ?? '')
  const [month, setMonth] = useState(defaultMonth)
  const options = previous.filter((p) => p.ministryId === ministryId && p.month < month).sort((a, b) => b.month.localeCompare(a.month))

  if (!ministries.length) return <p className="card p-4 text-subhead text-fg-2">Você não lidera nenhum ministério.</p>

  return (
    <form action={action} className="card space-y-3 p-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="ministryId">Ministério</label>
          <select id="ministryId" name="ministryId" className="field" value={ministryId} onChange={(e) => setMinistryId(e.target.value)}>
            {ministries.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="month">Mês</label>
          <input id="month" name="month" type="month" className="field" value={month} onChange={(e) => setMonth(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="duplicateFrom">Começar a partir de</label>
        <select id="duplicateFrom" name="duplicateFrom" className="field" defaultValue={options[0]?.id ?? ''} key={ministryId + month}>
          <option value="">Escala em branco (modelo do ministério)</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>Duplicar: {o.label}</option>
          ))}
        </select>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingText="Criando…">Criar escala</SubmitButton>
    </form>
  )
}
