import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { Atkinson_Hyperlegible_Next, Literata } from 'next/font/google'
import { product } from '@config/product'
import { getActor, getTenant, getThemeMode, getUiPrefs } from '@/server/context'
import { actorName, can } from '@/server/domain/permissions'
import { buildTheme } from '@/server/domain/theme'
import { BrandProvider, ViewerProvider, type Viewer } from '@/components/ui/Brand'
import './globals.css'

// Texto e interface: feita para baixa visão (Braille Institute). Títulos e versículo: Literata.
// O next/font não tem as métricas da Atkinson Next (fonte de 2025) para gerar o fallback ajustado;
// sem isto ele avisa "Failed to find font override values". Usamos fallbacks de sistema explícitos.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ['latin'],
  variable: '--font-atkinson',
  display: 'swap',
  adjustFontFallback: false,
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
})
const literata = Literata({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-literata',
  display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getTenant()
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  const arrival = tenant.settings.arrival
  return {
    metadataBase: new URL(`${proto}://${host}`),
    title: { default: tenant.shortName, template: `%s · ${tenant.shortName}` },
    description: product.description,
    // a foto da fachada aparece quando o link é compartilhado (WhatsApp, redes)
    openGraph: {
      siteName: tenant.name,
      locale: 'pt_BR',
      type: 'website',
      ...(arrival ? { images: [{ url: arrival.photoUrl, alt: arrival.photoAlt }] } : {}),
    },
    applicationName: tenant.shortName,
    appleWebApp: { capable: true, title: tenant.shortName, statusBarStyle: 'black-translucent' },
    icons: { icon: tenant.theme.logoUrl, apple: tenant.theme.logoUrl },
  }
}

export async function generateViewport(): Promise<Viewport> {
  const tenant = await getTenant()
  return {
    themeColor: tenant.theme.primary,
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
  }
}

/**
 * Antes da primeira pintura. Modo, tamanho do texto, contraste e movimento já vêm do cookie
 * (renderizados no servidor). O script só resolve o que depende do aparelho:
 * "Automático" (tema do sistema), alto contraste do sistema (se a pessoa nunca escolheu)
 * e o nível de vidro (por capacidade do aparelho).
 */
const PREFS_SCRIPT = `(function(){try{var d=document.documentElement;if(d.dataset.pref==='system'){var q=matchMedia('(prefers-color-scheme: dark)');var f=function(){d.dataset.mode=q.matches?'dark':'light'};f();q.addEventListener('change',function(){if(d.dataset.pref==='system')f()})}if(document.cookie.indexOf('pe-a11y=')<0&&matchMedia('(prefers-contrast: more)').matches)d.dataset.contrast='more';if(d.dataset.glass!=='off'){var g=localStorage.getItem('pe-glass');if(!g){var mem=navigator.deviceMemory||8,c=navigator.hardwareConcurrency||8;g=(mem<=3||c<=4)?'lite':'full'}d.dataset.glass=g}}catch(e){}})()`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [tenant, mode, prefs, actor] = await Promise.all([getTenant(), getThemeMode(), getUiPrefs(), getActor()])
  const theme = buildTheme(tenant.theme)
  const viewer: Viewer = actor
    ? { name: actorName(actor), kind: actor.kind === 'superadmin' ? 'superadmin' : 'member', canAdmin: can(actor, 'admin.access') }
    : null

  return (
    <html
      lang="pt-BR"
      className={`${atkinson.variable} ${literata.variable}`}
      suppressHydrationWarning
      data-pref={mode}
      data-mode={mode === 'dark' ? 'dark' : 'light'}
      data-contrast={prefs.highContrast ? 'more' : undefined}
      data-motion={prefs.reduceMotion ? 'reduce' : undefined}
      data-glass={prefs.reduceTransparency ? 'off' : 'full'}
      style={{ ['--text-scale' as string]: String(prefs.textScale) }}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
        <style dangerouslySetInnerHTML={{ __html: theme.css }} />
      </head>
      <body className="antialiased">
        <BrandProvider
          value={{
            name: tenant.name,
            shortName: tenant.shortName,
            logoUrl: tenant.theme.logoUrl,
            motto: tenant.motto,
            watermark: tenant.theme.watermark,
            texture: tenant.theme.texture,
          }}
        >
          <ViewerProvider value={viewer}>{children}</ViewerProvider>
        </BrandProvider>
      </body>
    </html>
  )
}
