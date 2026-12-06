'use client'

import type { ThemeMode } from '@/lib/appearance'

/** Aplica o modo na hora (antes da resposta do servidor), para a troca ser instantânea. */
export function applyThemeMode(mode: ThemeMode) {
  const d = document.documentElement
  d.dataset.pref = mode
  const dark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  d.dataset.mode = dark ? 'dark' : 'light'
}
