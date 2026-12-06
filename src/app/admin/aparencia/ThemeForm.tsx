'use client'

import { useActionState, useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import { FormMessage, FieldError, SubmitButton, Toggle } from '@/components/ui/Form'
import { STEPS, buildTheme, isHex, mix } from '@/server/domain/theme'
import type { TenantMotto, TenantTheme } from '@/server/domain/types'
import { saveThemeAction } from '../actions'

type Built = ReturnType<typeof buildTheme>

/** Prévia do header com as cores escolhidas (cores explícitas: ainda não foram salvas). */
function HeaderPreview({ built, motto, name, width, mode, compact }: { built: Built; motto: Pick<TenantMotto, 'text' | 'reference' | 'referenceShort' | 'bibleVersion' | 'enabled'>; name: string; width: number; mode: 'light' | 'dark'; compact?: boolean }) {
  const bg = compact
    ? mode === 'light' ? mix(built.primary[800], built.neutral[50], 0.9) : built.primary[900]
    : mode === 'light' ? built.primary[700] : built.primary[900]
  const verse = mode === 'light' ? built.accent[50] : built.neutral[50]
  const ref = built.accent[200]
  const page = mode === 'light' ? built.neutral[50] : built.night.bg
  const text = mode === 'light' ? built.neutral[950] : built.neutral[50]
  return (
    <figure className="shrink-0" style={{ width }}>
      <div className="overflow-hidden rounded-[var(--radius-md)] border border-line" style={{ background: page }}>
        <div className="px-3 py-3" style={{ background: bg, color: '#fff' }}>
          {compact ? (
            <div className="flex items-center gap-2">
              <span className="pebble size-7 shrink-0 bg-white" aria-hidden />
              <div className="min-w-0">
                {motto.enabled && <p className="font-display text-[1.0625rem] italic leading-6 [text-wrap:balance]" style={{ color: verse }}>“{motto.text}”</p>}
                <p className="text-[0.9375rem] font-bold" style={{ color: ref }}>
                  {motto.enabled && `${motto.referenceShort || motto.reference} · `}
                  <span style={{ color: '#fff' }}>Minhas escalas</span>
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="pebble size-10 shrink-0 bg-white" aria-hidden />
                <p className="font-display text-[1.125rem] font-semibold leading-tight">{name}</p>
              </div>
              {motto.enabled && (
                <>
                  <p className="mt-3 font-display text-[1.1875rem] italic leading-7 [text-wrap:balance]" style={{ color: verse }}>“{motto.text}”</p>
                  <p className="text-[1.0625rem] font-bold tracking-[0.06em] [font-variant-caps:all-small-caps]" style={{ color: ref }}>
                    {motto.reference}
                    {motto.bibleVersion && ` · ${motto.bibleVersion}`}
                  </p>
                </>
              )}
            </>
          )}
        </div>
        <p className="px-3 py-2 font-display text-[1.25rem] font-semibold" style={{ color: text }}>
          Bom dia, Maria!
        </p>
      </div>
      <figcaption className="mt-1 text-footnote text-fg-2">
        {compact ? 'Compacto' : 'Expandido'} · {mode === 'light' ? 'claro' : 'escuro'} · {width}px
      </figcaption>
    </figure>
  )
}

export function ThemeForm({ theme, motto, churchName }: { theme: TenantTheme; motto: TenantMotto; churchName: string }) {
  const [state, action] = useActionState(saveThemeAction, null)
  const [colors, setColors] = useState({ primary: theme.primary, accent: theme.accent, alert: theme.alert })
  const [m, setM] = useState(motto)
  const valid = isHex(colors.primary) && isHex(colors.accent) && isHex(colors.alert)
  const built = useMemo(() => (valid ? buildTheme({ ...colors, neutralHue: theme.neutralHue }) : null), [valid, colors, theme.neutralHue])

  const color = (name: 'primary' | 'accent' | 'alert', label: string, hint: string) => (
    <div className="flex items-end gap-3">
      <input
        type="color"
        value={isHex(colors[name]) ? colors[name] : '#000000'}
        onChange={(e) => setColors((c) => ({ ...c, [name]: e.target.value.toUpperCase() }))}
        className="h-[52px] w-16 shrink-0 cursor-pointer rounded-[var(--radius-sm)] border-2 border-line bg-surface p-1"
        aria-label={`${label}: escolher no seletor`}
      />
      <div className="flex-1">
        <label className="label" htmlFor={name}>
          {label} <span className="font-normal text-fg-2">· {hint}</span>
        </label>
        <input id={name} name={name} value={colors[name]} onChange={(e) => setColors((c) => ({ ...c, [name]: e.target.value.toUpperCase() }))} className="field font-mono" />
      </div>
    </div>
  )

  return (
    <form action={action} className="space-y-4">
      <section className="card space-y-4 p-4">
        <h2 className="font-display text-title3 font-semibold">Versículo do header</h2>
        <p className="text-callout text-fg-2">Aparece no topo de todas as telas, no login e nas escalas compartilhadas.</p>
        <div className="inset-group">
          <Toggle name="mottoEnabled" defaultChecked={m.enabled} label="Mostrar o versículo" hint="Desligado, o header mostra só o logo e o nome." />
        </div>
        <div>
          <label className="label" htmlFor="mottoText">Texto</label>
          <textarea id="mottoText" name="mottoText" rows={2} maxLength={140} value={m.text} onChange={(e) => setM({ ...m, text: e.target.value })} className="field" />
          <p className="ml-1 mt-1 text-footnote text-fg-2">{m.text.length}/140 · Lemas curtos (até ~60 letras) cabem numa linha no header compacto.</p>
          <FieldError state={state} name="text" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="mottoReference">Referência</label>
            <input id="mottoReference" name="mottoReference" value={m.reference} onChange={(e) => setM({ ...m, reference: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="mottoReferenceShort">Referência curta (header compacto)</label>
            <input id="mottoReferenceShort" name="mottoReferenceShort" value={m.referenceShort} onChange={(e) => setM({ ...m, referenceShort: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="mottoBibleVersion">Versão bíblica</label>
            <input id="mottoBibleVersion" name="mottoBibleVersion" value={m.bibleVersion ?? ''} onChange={(e) => setM({ ...m, bibleVersion: e.target.value })} className="field" placeholder="ARA, NVI, ACF…" />
          </div>
          <div>
            <label className="label" htmlFor="mottoReferenceSpoken">Como o leitor de tela deve falar</label>
            <input id="mottoReferenceSpoken" name="mottoReferenceSpoken" value={m.referenceSpoken} onChange={(e) => setM({ ...m, referenceSpoken: e.target.value })} className="field" placeholder="Primeiro Samuel, capítulo 7, versículo 12" />
          </div>
        </div>
        <div className="inset-group">
          <Toggle name="mottoOnLogin" defaultChecked={m.showOnLogin} label="Mostrar no login" />
          <Toggle name="mottoInExports" defaultChecked={m.showInExports} label="Incluir nas escalas compartilhadas" hint="Última linha do texto para WhatsApp." />
        </div>
      </section>

      <section className="card space-y-4 p-4">
        <h2 className="font-display text-title3 font-semibold">Cores</h2>
        {color('primary', 'Cor da igreja', 'header e botões')}
        {color('accent', 'Destaque', 'versículo e celebrações')}
        {color('alert', 'Alertas', 'avisos gentis e remover')}

        {built && (
          <>
            {(['primary', 'accent', 'alert', 'neutral'] as const).map((k) => (
              <div key={k} className="grid grid-cols-11 overflow-hidden rounded-[var(--radius-sm)] border border-line" aria-hidden>
                {STEPS.map((s) => (
                  <div key={s} className="h-7" style={{ background: built[k][s] }} title={`${s}: ${built[k][s]}`} />
                ))}
              </div>
            ))}
            <h3 className="text-headline font-bold">Contraste (WCAG)</h3>
            <ul className="space-y-1.5">
              {built.checks.map((c) => (
                <li key={c.pair} className="flex items-start gap-2 text-subhead">
                  {c.ok ? <Check size={18} strokeWidth={3} className="mt-0.5 shrink-0 text-success" aria-hidden /> : <X size={18} strokeWidth={3} className="mt-0.5 shrink-0 text-danger" aria-hidden />}
                  <span className="flex-1">{c.pair}</span>
                  <span className="tabular font-bold">
                    {c.ratio}:1 {c.aaa ? 'AAA' : c.ok ? 'AA' : 'insuficiente'}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-subhead text-fg-2">Para salvar, todas as combinações precisam passar. O texto principal precisa de 7:1 (AAA).</p>
          </>
        )}
      </section>

      {built && (
        <section className="card p-4">
          <h2 className="mb-3 font-display text-title3 font-semibold">Prévia do header</h2>
          <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
            <HeaderPreview built={built} motto={m} name={churchName} width={320} mode="light" />
            <HeaderPreview built={built} motto={m} name={churchName} width={320} mode="light" compact />
            <HeaderPreview built={built} motto={m} name={churchName} width={390} mode="light" compact />
            <HeaderPreview built={built} motto={m} name={churchName} width={320} mode="dark" />
          </div>
        </section>
      )}

      <section className="card space-y-3 p-4">
        <h2 className="font-display text-title3 font-semibold">Imagens e detalhes</h2>
        <div>
          <label className="label" htmlFor="logoUrl">Logo (link ou caminho)</label>
          <input id="logoUrl" name="logoUrl" defaultValue={theme.logoUrl} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="bannerUrl">Banner da home (link ou caminho)</label>
          <input id="bannerUrl" name="bannerUrl" defaultValue={theme.bannerUrl} className="field" />
        </div>
        <p className="text-subhead text-fg-2">O envio de imagens chega junto com o armazenamento na nuvem. Por enquanto, use um arquivo em /public ou um link.</p>
        <div className="inset-group">
          <Toggle name="watermark" defaultChecked={theme.watermark === 'stones'} label="Pedras empilhadas no header" hint="Marca d'água discreta do memorial." />
          <Toggle name="texture" defaultChecked={theme.texture === 'stone'} label="Textura de pedra no header" hint="Desliga sozinha em alto contraste e sem transparência." />
        </div>
        <p className="text-subhead text-fg-2">Direção visual: Memorial · Fontes: Literata (títulos) e Atkinson Hyperlegible Next (texto).</p>
      </section>

      <FormMessage state={state} />
      <SubmitButton className="w-full">Salvar aparência</SubmitButton>
    </form>
  )
}
