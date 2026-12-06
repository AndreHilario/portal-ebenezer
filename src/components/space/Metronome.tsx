'use client'

import { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { Minus, Pause, Play, Plus } from 'lucide-react'

/** Metrônomo simples (Web Audio, sem arquivos): 4 tempos, o 1º acentuado. Só toca quando a pessoa pede. */
export function Metronome({ initialBpm }: { initialBpm: number }) {
  const [bpm, setBpm] = useState(initialBpm)
  const [on, setOn] = useState(false)
  const [beat, setBeat] = useState(-1)
  const ctx = useRef<AudioContext | null>(null)
  const bpmRef = useRef(bpm)
  bpmRef.current = bpm

  useEffect(() => {
    if (!on) return
    const ac = (ctx.current ??= new AudioContext())
    void ac.resume()
    let next = ac.currentTime + 0.05
    let n = 0
    const timers: number[] = []
    const tick = () => {
      while (next < ac.currentTime + 0.12) {
        const accent = n % 4 === 0
        const osc = ac.createOscillator()
        const gain = ac.createGain()
        osc.frequency.value = accent ? 1320 : 880
        gain.gain.setValueAtTime(0.0001, next)
        gain.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.3, next + 0.002)
        gain.gain.exponentialRampToValueAtTime(0.0001, next + 0.06)
        osc.connect(gain).connect(ac.destination)
        osc.start(next)
        osc.stop(next + 0.07)
        const current = n % 4
        timers.push(window.setTimeout(() => setBeat(current), Math.max(0, (next - ac.currentTime) * 1000)))
        next += 60 / bpmRef.current
        n++
      }
    }
    const id = window.setInterval(tick, 25)
    tick()
    return () => {
      window.clearInterval(id)
      timers.forEach(clearTimeout)
      setBeat(-1)
    }
  }, [on])

  useEffect(() => () => void ctx.current?.close(), [])

  const change = (d: number) => setBpm((b) => Math.min(220, Math.max(30, b + d)))

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn btn-tinted btn-sm min-w-12 px-0" onClick={() => change(-2)} aria-label="Diminuir 2 batidas por minuto">
          <Minus size={20} aria-hidden />
        </button>
        <p className="text-center">
          <span className="font-display text-title1 font-semibold tabular">{bpm}</span>
          <span className="block text-subhead text-fg-2">batidas por minuto</span>
        </p>
        <button type="button" className="btn btn-tinted btn-sm min-w-12 px-0" onClick={() => change(2)} aria-label="Aumentar 2 batidas por minuto">
          <Plus size={20} aria-hidden />
        </button>
      </div>
      <div className="my-3 grid grid-cols-4 gap-2" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={clsx('h-3 rounded-full', beat === i ? (i === 0 ? 'bg-accent' : 'bg-fg-2') : 'bg-surface-2')} />
        ))}
      </div>
      <button type="button" aria-pressed={on} className={clsx('btn w-full', on ? 'btn-tinted' : 'btn-filled')} onClick={() => setOn((v) => !v)}>
        {on ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden />}
        {on ? 'Parar metrônomo' : 'Ligar metrônomo'}
      </button>
    </div>
  )
}
