import type { MetadataRoute } from 'next'
import { getTenant } from '@/server/context'

/** Manifesto PWA por igreja: nome, cores e ícone vêm do tenant. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const tenant = await getTenant()
  return {
    name: tenant.name,
    short_name: tenant.shortName,
    description: `Escalas, avisos e informações da ${tenant.shortName}`,
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: tenant.theme.primary,
    lang: 'pt-BR',
    icons: [
      { src: tenant.theme.logoUrl, sizes: '1080x1080', type: 'image/png', purpose: 'any' },
      { src: tenant.theme.logoUrl, sizes: '1080x1080', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
