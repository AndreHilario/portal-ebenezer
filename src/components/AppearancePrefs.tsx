'use client'

import { useState, useTransition } from 'react'
import clsx from 'clsx'
import { Check } from 'lucide-react'
import type { ThemeMode } from '@/lib/appearance'
import type { PersonPreferences } from '@/server/domain/types'
import { setAppearanceAction, setPreferencesAction } from '@/app/_actions/appearance'
import { TextSizeControl } from './ui/TextSize'
import { applyThemeMode } from './theme-client'

/** Aplica as opções de acessibilidade na hora (o servidor guarda em seguida). */
function applyPrefs(p: Partial<PersonPreferences>) {
  const d = document.documentElement
  if (p.highContrast !== undefined) {
    if (p.highContrast) d.dataset.contrast = 'more'
    else delete d.dataset.contrast
  }
  if (p.reduceMotion !== undefined) {
    if (p.reduceMotion) d.dataset.motion = 'reduce'
    else delete d.dataset.motion
  }
  if (p.reduceTransparency !== undefined) {
    d.dataset.glass = p.reduceTransparency ? 'off' : localStorage.getItem('pe-glass') || 'full'
  }
}

function Saved({ show }: { show: boolean }) {
  return (
    <p role="status" className={clsx('mx-1 mt-2 flex items-center gap-1.5 text-subhead font-bold text-success', !show && 'invisible')}>
      <Check size={18} strokeWidth={3} aria-hidden /> {show ? 'Salvo' : ''}
    </p>
  )
}

function Switch({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left">
      <span className="flex-1">
        <span className="block text-body font-semibold">{label}</span>
        <span className="block text-callout text-fg-2">{hint}</span>
      </span>
      <span className="shrink-0 text-subhead font-bold text-fg-2">{checked ? 'Ligado' : 'Desligado'}</span>
      <span className={clsx('relative h-8 w-[52px] shrink-0 rounded-full ring-1 ring-line transition-colors', checked ? 'bg-success' : 'bg-fg-3/40')} aria-hidden>
        <span className={clsx('absolute top-0.5 size-7 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
      </span>
    </button>
  )
}

/**
 * Preferências de leitura e aparência. Para membros, ficam salvas na conta (valem em qualquer
 * aparelho); para o super admin (definido no .env), ficam neste navegador.
 */
export function AppearancePrefs({ initialMode, initialPrefs, savedInAccount }: { initialMode: ThemeMode; initialPrefs: PersonPreferences; savedInAccount: boolean }) {
  const [mode, setMode] = useState<ThemeMode>(initialMode)
  const [prefs, setPrefs] = useState(initialPrefs)
  const [saved, setSaved] = useState(false)
  const [, start] = useTransition()

  const flash = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const changeMode = (m: ThemeMode) => {
    setMode(m)
    applyThemeMode(m)
    start(() => setAppearanceAction(m))
    flash()
  }

  const toggle = (k: 'highContrast' | 'reduceMotion' | 'reduceTransparency', v: boolean) => {
    setPrefs((p) => ({ ...p, [k]: v }))
    applyPrefs({ [k]: v })
    start(() => setPreferencesAction({ [k]: v }))
    flash()
  }

  const where = savedInAccount ? 'Fica salvo na sua conta e vale em qualquer aparelho.' : 'Fica salvo neste navegador.'

  return (
    <div>
      <h2 className="section-title">Tamanho do texto</h2>
      <div className="card p-4">
        <TextSizeControl onChanged={flash} />
      </div>

      <h2 className="section-title">Claro ou escuro</h2>
      <div className="card p-4">
        <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-2">
          {(
            [
              ['light', 'Claro', 'verde e creme'],
              ['dark', 'Escuro', 'verde-noite'],
              ['system', 'Automático', 'como o celular'],
            ] as const
          ).map(([v, l, hint]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={mode === v}
              onClick={() => changeMode(v)}
              className={clsx(
                'flex min-h-20 flex-col items-center justify-center rounded-[var(--radius-md)] border-2 px-1 py-2 text-center',
                mode === v ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-line bg-surface text-fg',
              )}
            >
              <span className="text-callout font-bold">{l}</span>
              <span className="text-footnote">{hint}</span>
            </button>
          ))}
        </div>
      </div>

      <h2 className="section-title">Facilitar a leitura</h2>
      <div className="inset-group">
        <Switch label="Alto contraste" hint="Cores mais fortes e bordas marcadas." checked={prefs.highContrast} onChange={(v) => toggle('highContrast', v)} />
        <Switch label="Menos movimento" hint="Sem animações ao trocar de tela." checked={prefs.reduceMotion} onChange={(v) => toggle('reduceMotion', v)} />
        <Switch label="Sem transparência" hint="Barras sólidas, mais leves em celulares simples." checked={prefs.reduceTransparency} onChange={(v) => toggle('reduceTransparency', v)} />
      </div>
      <p className="mx-1 mt-2 text-subhead text-fg-2">{where}</p>
      <Saved show={saved} />
    </div>
  )
}
