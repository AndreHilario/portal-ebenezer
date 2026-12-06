'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { ChevronLeft, ChevronRight, Maximize, Minimize } from 'lucide-react'
import { capoOptions } from '@/server/domain/music'
import { ChordChart } from './ChordChart'

export type StageItem = {
  key: string
  title: string
  subtitle: string
  group: string
  songKey?: string
  chords?: string
  chordsKey?: string
}

/**
 * Modo palco: uma música por vez, letra grande, navegação por botões grandes e por teclado
 * (setas e PageUp/PageDown, que é o que os pedais Bluetooth de virar página enviam).
 * Mantém a tela acesa (Wake Lock) e oferece tela cheia.
 */
export function Stage({ items, dateLabel }: { items: StageItem[]; dateLabel: string }) {
  const [i, setI] = useState(0)
  const [full, setFull] = useState(false)
  const [awake, setAwake] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const item = items[i]

  const go = useCallback(
    (d: number) => {
      setI((x) => Math.min(items.length - 1, Math.max(0, x + d)))
    },
    [items.length],
  )

  useEffect(() => {
    if (full) box.current?.scrollTo({ top: 0 })
    else box.current?.scrollIntoView({ block: 'start' })
  }, [i, full])

  // teclado / pedal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select')) return
      if (['ArrowRight', 'PageDown', 'ArrowDown'].includes(e.key) && !(e.key === 'ArrowDown' && !full)) {
        e.preventDefault()
        go(1)
      } else if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(e.key) && !(e.key === 'ArrowUp' && !full)) {
        e.preventDefault()
        go(-1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, full])

  // tela sempre acesa enquanto o modo palco está aberto
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    const request = async () => {
      try {
        lock = (await navigator.wakeLock?.request('screen')) ?? null
        setAwake(!!lock)
        lock?.addEventListener('release', () => setAwake(false))
      } catch {
        setAwake(false)
      }
    }
    const onVis = () => document.visibilityState === 'visible' && void request()
    void request()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      void lock?.release()
    }
  }, [])

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === box.current)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void box.current?.requestFullscreen?.()
  }

  if (!item) return <p className="card p-4 text-callout text-fg-2">Sem músicas definidas para este culto.</p>
  const capo = item.songKey ? capoOptions(item.songKey, 1)[0] : undefined

  return (
    <div ref={box} className={clsx('scroll-mt-24', full && 'overflow-y-auto bg-bg px-4 pt-4')}>
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex-1 text-subhead font-bold text-fg-2" aria-live="polite">
          {i + 1} de {items.length} · {item.group}
          {full && <span className="font-normal"> · {dateLabel}</span>}
        </p>
        <button type="button" className="btn btn-tinted btn-sm" onClick={toggleFull}>
          {full ? <Minimize size={20} aria-hidden /> : <Maximize size={20} aria-hidden />}
          {full ? 'Sair da tela cheia' : 'Tela cheia'}
        </button>
      </div>

      <label className="sr-only" htmlFor="stage-jump">
        Ir para a música
      </label>
      <select id="stage-jump" className="field mt-2" value={i} onChange={(e) => setI(Number(e.target.value))}>
        {items.map((it, n) => (
          <option key={it.key} value={n}>
            {n + 1}. {it.title}
          </option>
        ))}
      </select>

      <article className="mt-4" aria-live="polite">
        <h2 className="font-display text-[calc(var(--text-title1)*1.15)] font-semibold leading-tight">{item.title}</h2>
        <p className="mt-1 text-headline text-fg-2">
          {[item.subtitle, item.songKey && `Tom ${item.songKey}`, capo && capo.capo > 0 && `capo ${capo.capo} (formas de ${capo.shape})`].filter(Boolean).join(' · ')}
        </p>
        <div className="mt-4">
          {item.chords ? (
            <ChordChart key={item.key} chords={item.chords} chordsKey={item.chordsKey} churchKey={item.songKey} stage />
          ) : (
            <p className="card p-4 text-callout text-fg-2">A cifra desta música ainda não está no app. Use a pasta de cifras ou o arquivo da música.</p>
          )}
        </div>
      </article>

      <nav
        aria-label="Trocar de música"
        className={clsx('mt-6 grid grid-cols-2 gap-2 py-2', full && 'sticky bottom-0 z-10 bg-bg')}
      >
        <button type="button" className="btn btn-tinted min-h-16" disabled={i === 0} onClick={() => go(-1)}>
          <ChevronLeft size={24} aria-hidden /> Anterior
        </button>
        <button type="button" className="btn btn-filled min-h-16" disabled={i === items.length - 1} onClick={() => go(1)}>
          {i === items.length - 1 ? 'Última' : 'Próxima'} <ChevronRight size={24} aria-hidden />
        </button>
      </nav>
      {i < items.length - 1 && <p className="pb-4 text-center text-subhead text-fg-2">Depois: {items[i + 1].title}</p>}
      {!awake && <p className="pb-4 text-center text-footnote text-fg-2">Dica: deixe o celular sem bloqueio automático durante o culto.</p>}
    </div>
  )
}
