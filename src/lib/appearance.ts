import type { PersonPreferences, TextScale } from '@/server/domain/types'
/** Aparência (claro/escuro). Compartilhado entre servidor e cliente. */
export type ThemeMode = 'light' | 'dark' | 'system'

export const THEME_COOKIE = 'pe-mode'
export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365
/** Padrão do sistema: claro (verde e branco). */
export const DEFAULT_THEME_MODE: ThemeMode = 'light'

export const isThemeMode = (v: unknown): v is ThemeMode => v === 'light' || v === 'dark' || v === 'system'

export const resolveThemeMode = (v: unknown): ThemeMode => (isThemeMode(v) ? v : DEFAULT_THEME_MODE)

/* ---------- acessibilidade (tamanho do texto, contraste, movimento, transparência) ---------- */

export const TEXT_SCALES: { value: TextScale; label: string; short: string }[] = [
  { value: 1, label: 'Normal', short: 'A' },
  { value: 1.15, label: 'Grande', short: 'A+' },
  { value: 1.3, label: 'Muito grande', short: 'A++' },
]

export const PREFS_COOKIE = 'pe-a11y'
export const DEFAULT_PREFS: PersonPreferences = { textScale: 1, highContrast: false, reduceMotion: false, reduceTransparency: false }

export const isTextScale = (v: unknown): v is TextScale => v === 1 || v === 1.15 || v === 1.3

/** Cookie compacto: "1.15|c|m|t" (escala + letras das opções ligadas). */
export function encodePrefs(p: PersonPreferences): string {
  return [String(p.textScale), p.highContrast ? 'c' : '', p.reduceMotion ? 'm' : '', p.reduceTransparency ? 't' : ''].join('|')
}

export function decodePrefs(raw: string | undefined): PersonPreferences {
  if (!raw) return DEFAULT_PREFS
  const [scale, ...flags] = raw.split('|')
  const n = Number(scale)
  return {
    textScale: isTextScale(n) ? n : 1,
    highContrast: flags.includes('c'),
    reduceMotion: flags.includes('m'),
    reduceTransparency: flags.includes('t'),
  }
}
