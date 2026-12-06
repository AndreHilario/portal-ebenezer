'use client'

import { useEffect, useState, useTransition } from 'react'
import { Moon, Sun } from 'lucide-react'
import { setAppearanceAction } from '@/app/_actions/appearance'
import { applyThemeMode } from './theme-client'

/** Troca claro/escuro (verde e creme ↔ verde-noite). Ícone + texto do modo para onde vai. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const [dark, setDark] = useState(false)
  const [, start] = useTransition()

  useEffect(() => setDark(document.documentElement.dataset.mode === 'dark'), [])

  const toggle = () => {
    const next = dark ? 'light' : 'dark'
    setDark(!dark)
    applyThemeMode(next)
    start(() => setAppearanceAction(next))
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}
      className={`inline-flex min-h-12 items-center gap-1.5 rounded-full bg-accent-soft px-3 text-subhead font-bold text-on-accent-soft ${className}`}
    >
      {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
      <span aria-hidden>{dark ? 'Claro' : 'Escuro'}</span>
    </button>
  )
}
