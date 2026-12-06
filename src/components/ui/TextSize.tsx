'use client'

import { useEffect, useState, useTransition } from 'react'
import clsx from 'clsx'
import { setPreferencesAction } from '@/app/_actions/appearance'
import { TEXT_SCALES } from '@/lib/appearance'
import type { TextScale } from '@/server/domain/types'

export function currentScale(): TextScale {
  const v = Number(getComputedStyle(document.documentElement).getPropertyValue('--text-scale')) || 1
  return (TEXT_SCALES.find((s) => s.value === v)?.value ?? 1) as TextScale
}

/** Escolha A / A+ / A++ com efeito imediato (e salvo na conta, para membros). */
export function TextSizeControl({ onChanged, compact = false }: { onChanged?: (v: TextScale) => void; compact?: boolean }) {
  const [value, setValue] = useState<TextScale>(1)
  const [, start] = useTransition()
  useEffect(() => setValue(currentScale()), [])

  const pick = (v: TextScale) => {
    setValue(v)
    document.documentElement.style.setProperty('--text-scale', String(v))
    start(() => setPreferencesAction({ textScale: v }))
    onChanged?.(v)
  }

  return (
    <div role="radiogroup" aria-label="Tamanho do texto" className="grid grid-cols-3 gap-2">
      {TEXT_SCALES.map((s, i) => (
        <button
          key={s.value}
          type="button"
          role="radio"
          aria-checked={value === s.value}
          onClick={() => pick(s.value)}
          className={clsx(
            'flex flex-col items-center justify-center gap-1 border-2 px-1 py-2 transition-colors',
            compact ? 'min-h-16 rounded-[var(--radius-sm)]' : 'min-h-24 rounded-[var(--radius-md)]',
            value === s.value ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-line bg-surface text-fg',
          )}
        >
          <span className="font-display font-semibold leading-none" style={{ fontSize: `${(compact ? 1.0625 : 1.25) + i * (compact ? 0.25 : 0.4)}rem` }} aria-hidden>
            {s.short}
          </span>
          <span className="text-footnote font-bold">{s.label}</span>
        </button>
      ))}
    </div>
  )
}
