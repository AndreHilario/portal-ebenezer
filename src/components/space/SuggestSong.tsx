'use client'

import { useActionState, useEffect, useId, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import { suggestSongAction } from '@/app/app/ministerio/actions'
import { FieldError, FormMessage, SubmitButton } from '@/components/ui/Form'
import { Sheet } from '@/components/ui/Sheet'

type Props = {
  slug: string
  songs: { id: string; title: string; number?: string }[]
  dates: { date: string; label: string }[]
  preset?: { id: string; title: string }
  className?: string
}

/** "Sugerir uma música": abre uma folha com o formulário. O líder recebe um aviso. */
export function SuggestButton({ slug, songs, dates, preset, className }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className ?? 'btn btn-tinted w-full'} onClick={() => setOpen(true)}>
        <Lightbulb size={20} aria-hidden /> {preset ? 'Sugerir para um culto' : 'Sugerir uma música'}
      </button>
      <Sheet open={open} onOpenChange={setOpen} title={preset ? `Sugerir “${preset.title}”` : 'Sugerir uma música'} description="O líder do ministério recebe sua sugestão e decide se entra no repertório.">
        {open && <SuggestForm slug={slug} songs={songs} dates={dates} preset={preset} onDone={() => setOpen(false)} />}
      </Sheet>
    </>
  )
}

function SuggestForm({ slug, songs, dates, preset, onDone }: Omit<Props, 'className'> & { onDone: () => void }) {
  const [state, action] = useActionState(suggestSongAction.bind(null, slug), null)
  const id = useId()
  useEffect(() => {
    if (!state?.ok) return
    const t = setTimeout(onDone, 1800)
    return () => clearTimeout(t)
  }, [state, onDone])

  return (
    <form action={action} className="space-y-3">
      {preset ? (
        <input type="hidden" name="songId" value={preset.id} />
      ) : (
        <>
          <datalist id={`${id}-songs`}>
            {songs.map((s) => (
              <option key={s.id} value={s.title}>
                {s.number ? `Hino ${s.number}` : undefined}
              </option>
            ))}
          </datalist>
        </>
      )}
      <div>
        <label className="label" htmlFor={`${id}-title`}>
          Música
        </label>
        <input
          id={`${id}-title`}
          name="title"
          required
          defaultValue={preset?.title}
          readOnly={!!preset}
          list={preset ? undefined : `${id}-songs`}
          className="field"
          placeholder="Nome da música (pode ser uma nova)"
          autoComplete="off"
        />
        <FieldError state={state} name="title" />
      </div>
      {!preset && (
        <div>
          <label className="label" htmlFor={`${id}-link`}>
            Link para ouvir <span className="font-normal text-fg-2">· opcional</span>
          </label>
          <input id={`${id}-link`} name="link" type="url" inputMode="url" className="field" placeholder="https://youtu.be/..." />
          <FieldError state={state} name="link" />
        </div>
      )}
      <div>
        <label className="label" htmlFor={`${id}-date`}>
          Para qual culto?
        </label>
        <select id={`${id}-date`} name="forDate" className="field" defaultValue="">
          <option value="">Qualquer domingo</option>
          {dates.map((d) => (
            <option key={d.date} value={d.date}>
              {d.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`${id}-note`}>
          Por que essa música? <span className="font-normal text-fg-2">· opcional</span>
        </label>
        <textarea id={`${id}-note`} name="note" rows={2} maxLength={300} className="field" placeholder="Ex.: combina com a pregação sobre gratidão" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full">Enviar sugestão</SubmitButton>
    </form>
  )
}
