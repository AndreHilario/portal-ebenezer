'use client'

import { createContext, useContext } from 'react'
import type { TenantMotto, TenantTheme } from '@/server/domain/types'

/** Dados de marca do tenant que todo header precisa (vêm do layout raiz, nunca fixos no código). */
export type BrandInfo = {
  name: string
  shortName: string
  logoUrl: string
  motto: TenantMotto
  watermark: TenantTheme['watermark']
  texture: TenantTheme['texture']
}

const BrandContext = createContext<BrandInfo | null>(null)

export function BrandProvider({ value, children }: { value: BrandInfo; children: React.ReactNode }) {
  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>
}

export function useBrand(): BrandInfo {
  const v = useContext(BrandContext)
  if (!v) throw new Error('BrandProvider ausente no layout raiz')
  return v
}

/** Quem está usando (para o menu da conta no header). Nunca contém e-mail nem dado sensível. */
export type Viewer = {
  name: string
  kind: 'member' | 'superadmin'
  /** Pode abrir a área administrativa. */
  canAdmin: boolean
} | null

const ViewerContext = createContext<Viewer>(null)

export function ViewerProvider({ value, children }: { value: Viewer; children: React.ReactNode }) {
  return <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>
}

export function useViewer(): Viewer {
  return useContext(ViewerContext)
}
