'use client'

import { useActionState } from 'react'
import { FormMessage, SubmitButton, Toggle } from '@/components/ui/Form'
import { setLinksAction, setRolesAction } from '../../actions'

export function RolesForm({ personId, isAdmin, leaderOf, ministries }: { personId: string; isAdmin: boolean; leaderOf: string[]; ministries: { id: string; name: string }[] }) {
  const [state, action] = useActionState(setRolesAction.bind(null, personId), null)
  return (
    <form action={action}>
      <div className="inset-group">
        <Toggle name="admin" defaultChecked={isAdmin} label="Administrador da igreja" hint="Acesso total: pessoas, ministérios, site e aparência" />
        {ministries.map((m) => (
          <label key={m.id} className="flex min-h-12 items-center gap-3 px-4 py-2">
            <input type="checkbox" name="leaderOf" value={m.id} defaultChecked={leaderOf.includes(m.id)} className="size-5 accent-[var(--accent)]" />
            <span className="text-body">Líder de {m.name}</span>
          </label>
        ))}
      </div>
      <p className="mx-4 mt-1.5 text-footnote text-fg-2">O líder monta e publica as escalas do ministério dele e vincula pessoas à equipe.</p>
      <div className="mt-2 space-y-2">
        <FormMessage state={state} />
        <SubmitButton className="btn-sm">Salvar papéis</SubmitButton>
      </div>
    </form>
  )
}

export function LinksForm({
  personId, ministry, categories, functions, selected,
}: {
  personId: string
  ministry: { id: string; name: string; color: string }
  categories: { id: string; name: string }[]
  functions: { id: string; name: string }[]
  selected: string[]
}) {
  const [state, action] = useActionState(setLinksAction.bind(null, personId, ministry.id), null)
  const groups = categories.length ? categories : [{ id: '_', name: '' }]
  return (
    <form action={action} className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-sep px-4 py-2.5">
        <span className="size-2.5 rounded-full" style={{ background: ministry.color }} aria-hidden />
        <span className="flex-1 text-headline font-semibold">{ministry.name}</span>
      </div>
      <div className="space-y-3 px-4 py-3">
        {functions.length === 0 && <p className="text-subhead text-fg-2">Cadastre funções em Mais › Ministérios.</p>}
        {groups.map((g) => (
          <fieldset key={g.id}>
            {g.name && <legend className="mb-1 text-footnote font-semibold text-fg-2">{g.name}</legend>}
            <div className="flex flex-wrap gap-2">
              {functions.map((f) => {
                const key = `${g.id}:${f.id}`
                return (
                  <label key={key} className="chip cursor-pointer has-[:checked]:bg-accent has-[:checked]:text-on-accent">
                    <input type="checkbox" name={`fn:${key}`} defaultChecked={selected.includes(key)} className="sr-only" />
                    {f.name}
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
        <div className="flex items-center gap-2 pt-1">
          <SubmitButton className="btn-sm">Salvar</SubmitButton>
          <FormMessage state={state} />
        </div>
      </div>
    </form>
  )
}
