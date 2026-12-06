'use client'

import { Fragment, useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { firstChord, parseChart, prefersFlats, semitonesBetween, transposeChart, transposeKey } from '@/server/domain/chords'
import { capoOptions } from '@/server/domain/music'

const SIZES = [
  { id: 'md', label: 'A', cls: 'text-body' },
  { id: 'lg', label: 'A+', cls: 'text-title3' },
  { id: 'xl', label: 'A++', cls: 'text-title1' },
] as const
type Size = (typeof SIZES)[number]['id']
const SIZE_KEY = 'pe-chart-size'

/**
 * Cifra no tom da igreja: já abre transposta para `churchKey`, com meio tom acima/abaixo,
 * capotraste (mostra as formas fáceis) e tamanho da letra (lembrado neste aparelho).
 */
export function ChordChart({
  chords,
  chordsKey,
  churchKey,
  stage = false,
}: {
  chords: string
  chordsKey?: string
  churchKey?: string
  stage?: boolean
}) {
  const parsed = useMemo(() => parseChart(chords), [chords])
  const base = chordsKey ?? firstChord(chords) ?? 'C'
  const home = churchKey ? semitonesBetween(base, churchKey) : 0
  const [offset, setOffset] = useState(home)
  const [capoOn, setCapoOn] = useState(false)
  const [size, setSize] = useState<Size>(stage ? 'lg' : 'md')

  useEffect(() => {
    const saved = localStorage.getItem(SIZE_KEY) as Size | null
    if (saved && SIZES.some((s) => s.id === saved)) setSize(saved)
  }, [])
  const pickSize = (s: Size) => {
    setSize(s)
    localStorage.setItem(SIZE_KEY, s)
  }

  const key = transposeKey(base, offset)
  const capo = capoOptions(key, 1)[0]
  const useCapo = capoOn && !!capo && capo.capo > 0
  const shown = useCapo ? offset - capo.capo : offset
  const shownKey = transposeKey(base, shown)
  const lines = useMemo(() => transposeChart(parsed, shown, prefersFlats(shownKey)), [parsed, shown, shownKey])

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Tom da cifra">
        <button type="button" className="btn btn-tinted btn-sm min-w-12 px-0" onClick={() => setOffset((o) => o - 1)} aria-label="Meio tom abaixo">
          <Minus size={20} aria-hidden />
        </button>
        <p className="min-w-20 text-center" aria-live="polite">
          <span className="block text-footnote text-fg-2">Tom</span>
          <strong className="font-display text-title2">{key}</strong>
        </p>
        <button type="button" className="btn btn-tinted btn-sm min-w-12 px-0" onClick={() => setOffset((o) => o + 1)} aria-label="Meio tom acima">
          <Plus size={20} aria-hidden />
        </button>
        {((offset - home) % 12 !== 0 || (!churchKey && offset !== 0)) && (
          <button type="button" className="btn btn-plain btn-sm" onClick={() => setOffset(home)}>
            <RotateCcw size={18} aria-hidden /> {churchKey ? `Tom da igreja (${churchKey})` : 'Tom original'}
          </button>
        )}
      </div>
      {churchKey && (offset - home) % 12 === 0 && <p className="mt-1 text-subhead text-fg-2">Já no tom da igreja.</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        {capo && capo.capo > 0 && (
          <button type="button" className="chip" aria-pressed={capoOn} onClick={() => setCapoOn((v) => !v)}>
            {capoOn ? `Capo na ${capo.capo}ª casa · formas de ${capo.shape}` : `Usar capotraste (${capo.capo}ª casa)`}
          </button>
        )}
        <div className="flex gap-1" role="radiogroup" aria-label="Tamanho da letra da cifra">
          {SIZES.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={size === s.id} className="chip min-w-12 justify-center font-display" onClick={() => pickSize(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {useCapo && (
        <p className="tag mt-3">
          Capotraste na {capo.capo}ª casa: acordes abaixo em formas de {shownKey}, soando em {key}.
        </p>
      )}

      <div className={clsx('mt-4 space-y-1 leading-snug', SIZES.find((s) => s.id === size)!.cls)}>
        {lines.map((l, i) => {
          if (l.kind === 'blank') return <div key={i} className="h-3" aria-hidden />
          if (l.kind === 'section') return <p key={i} className="eyebrow !mt-4 text-fg-2">{l.text}</p>
          if (l.kind === 'chords')
            return (
              <p key={i} className="flex flex-wrap gap-x-5 font-bold text-accent">
                {l.chords.map((c, j) => (
                  <span key={j}>{c}</span>
                ))}
              </p>
            )
          const hasChord = l.words.some((w) => w.some((u) => u.chord))
          return (
            <p key={i} className={hasChord ? 'pt-0.5' : undefined}>
              {l.words.map((w, j) => (
                <Fragment key={j}>
                  {j > 0 && ' '}
                  <span className="inline-flex whitespace-nowrap align-bottom">
                    {w.map((u, k) =>
                      hasChord ? (
                        <span key={k} className="inline-flex flex-col">
                          <span className="min-h-[1.25em] pr-1 font-bold leading-tight text-accent">{u.chord ?? ''}</span>
                          <span>{u.text || ' '}</span>
                        </span>
                      ) : (
                        <span key={k}>{u.text}</span>
                      ),
                    )}
                  </span>
                </Fragment>
              ))}
            </p>
          )
        })}
      </div>
    </div>
  )
}
