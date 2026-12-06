'use server'

import { isTextScale, isThemeMode, type ThemeMode } from '@/lib/appearance'
import type { PersonPreferences } from '@/server/domain/types'
import { setAppearance, setPreferences } from '@/server/services/member'

/** Usada pela página inicial e pelas telas de perfil (membro e admin). */
export async function setAppearanceAction(mode: ThemeMode) {
  if (!isThemeMode(mode)) return
  await setAppearance(mode)
}

/** Tamanho do texto e opções de acessibilidade (Perfil e atalho "Aa" do header). */
export async function setPreferencesAction(patch: Partial<PersonPreferences>) {
  const clean: Partial<PersonPreferences> = {}
  if (patch.textScale !== undefined && isTextScale(patch.textScale)) clean.textScale = patch.textScale
  for (const k of ['highContrast', 'reduceMotion', 'reduceTransparency'] as const) if (typeof patch[k] === 'boolean') clean[k] = patch[k]
  await setPreferences(clean)
}
