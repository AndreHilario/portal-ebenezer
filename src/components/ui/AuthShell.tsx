import type { Tenant } from '@/server/domain/types'
import { PebbleLogo } from './Logo'
import { MottoVerse, StonesMark } from './Motto'

/** Telas sem tab bar (login, convite): header da igreja com logo + versículo e conteúdo estreito. */
export function AuthShell({ tenant, children }: { tenant: Tenant; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      <header role="banner" className={`brand-zone relative overflow-hidden bg-brand ${tenant.theme.texture === 'stone' ? 'texture-stone' : ''}`} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        {tenant.theme.watermark === 'stones' && <StonesMark size={170} className="pointer-events-none absolute -right-6 bottom-[-24px] text-white opacity-[0.07]" />}
        <div className="relative mx-auto flex max-w-md flex-col items-center px-5 pb-8 pt-8 text-center">
          <PebbleLogo src={tenant.theme.logoUrl} size={88} priority />
          <p className="mt-3 font-display text-title2 font-semibold leading-tight">{tenant.name}</p>
          {tenant.motto.showOnLogin && <MottoVerse motto={tenant.motto} variant="login" className="mt-4" />}
        </div>
      </header>
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-md px-4 pb-12 pt-6 outline-none">
        {children}
      </main>
    </div>
  )
}
