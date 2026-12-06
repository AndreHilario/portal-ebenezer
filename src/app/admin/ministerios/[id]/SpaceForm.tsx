'use client'

import { useActionState } from 'react'
import { FieldError, FormMessage, SubmitButton, Toggle } from '@/components/ui/Form'
import type { MinistrySpace } from '@/server/domain/types'
import { saveSpaceAction } from '../../actions'

/** Espaço do ministério: só quem serve nele vê (links de apoio, repertório do domingo). */
export function SpaceForm({ ministryId, space }: { ministryId: string; space?: MinistrySpace }) {
  const [state, action] = useActionState(saveSpaceAction.bind(null, ministryId), null)
  const res = [0, 1, 2].map((i) => space?.resources[i])
  return (
    <form action={action} className="card space-y-3 p-4">
      <p className="text-callout text-fg-2">
        Uma página só para quem serve neste ministério: links (pasta de cifras no Drive, materiais) e, se ligado, o repertório de cada culto
        tirado das linhas de texto da escala.
      </p>
      <div className="inset-group">
        <Toggle name="spaceEnabled" defaultChecked={space?.enabled ?? false} label="Ativar o espaço do ministério" />
        <Toggle name="spaceRepertoire" defaultChecked={space?.repertoire ?? false} label="Mostrar repertório e músicas" hint="Para ministérios de música." />
      </div>
      {res.map((r, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[12rem_1fr]">
          <div>
            <label className="label" htmlFor={`resLabel${i}`}>
              Nome do link {i + 1}
            </label>
            <input id={`resLabel${i}`} name={`resLabel${i}`} defaultValue={r?.label} className="field" placeholder={i === 0 ? 'Cifras do Louvor' : 'Opcional'} />
          </div>
          <div>
            <label className="label" htmlFor={`resUrl${i}`}>
              Link {i + 1}
            </label>
            <input id={`resUrl${i}`} name={`resUrl${i}`} type="url" defaultValue={r?.url} className="field" placeholder="https://drive.google.com/drive/folders/..." />
            <FieldError state={state} name={`resources.${i}.url`} />
          </div>
        </div>
      ))}
      <p className="text-subhead text-fg-2">Pasta do Google Drive compartilhada como “qualquer pessoa com o link” pode ser vista dentro do app.</p>
      <FormMessage state={state} />
      <SubmitButton className="w-full">Salvar espaço</SubmitButton>
    </form>
  )
}
