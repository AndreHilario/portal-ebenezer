'use client'

import { useBrand } from '@/components/ui/Brand'
import { PebbleLogo } from '@/components/ui/Logo'
import { MottoVerse, StonesMark } from '@/components/ui/Motto'

/**
 * Carregamento (e "splash" ao abrir o app instalado): o mesmo header da igreja com logo +
 * versículo, e blocos estáticos no lugar do conteúdo. Não pisca nem anima (sem shimmer).
 */
export default function Loading() {
  const brand = useBrand()
  return (
    <div role="status" aria-live="polite">
      <div aria-hidden className={`brand-zone relative overflow-hidden bg-brand ${brand.texture === 'stone' ? 'texture-stone' : ''}`} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        {brand.watermark === 'stones' && <StonesMark size={150} className="pointer-events-none absolute -right-4 bottom-[-18px] text-white opacity-[0.07]" />}
        <div className="relative mx-auto max-w-2xl px-4 pb-5 pt-[3.75rem]">
          <div className="flex items-center gap-3">
            <PebbleLogo src={brand.logoUrl} size={56} priority />
            <p className="font-display text-title2 font-semibold leading-tight">{brand.name}</p>
          </div>
          <MottoVerse motto={brand.motto} className="mt-4" />
        </div>
      </div>
      <div className="mx-auto max-w-2xl space-y-3 px-4 pt-6" aria-hidden>
        <div className="h-10 w-2/3 rounded-[var(--radius-sm)] bg-surface-2" />
        <div className="h-40 rounded-[var(--radius-lg)] bg-surface-2" />
        <div className="h-24 rounded-[var(--radius-lg)] bg-surface-2" />
      </div>
      <p className="sr-only">Carregando…</p>
    </div>
  )
}
