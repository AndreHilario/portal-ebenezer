import { NextResponse, type NextRequest } from 'next/server'

/**
 * Resolve a igreja (tenant) da requisição, nesta ordem:
 *   1. /t/{slug}/...            (fallback por caminho: dev, demo)
 *   2. {slug}.ROOT_DOMAIN      (subdomínio da plataforma; também {slug}.localhost)
 *   3. DEFAULT_TENANT_SLUG     (deploy de uma igreja só, ex.: *.vercel.app)
 * Domínio próprio (tabela de domínios) entra junto com o adaptador Supabase.
 * O slug segue para a aplicação no header x-tenant-slug.
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl
  const host = (request.headers.get('host') ?? '').split(':')[0].toLowerCase()
  const root = (process.env.ROOT_DOMAIN ?? '').toLowerCase()
  let slug: string | null = null
  let rewrite: URL | null = null

  const pathMatch = url.pathname.match(/^\/t\/([a-z0-9-]+)(\/.*)?$/)
  if (pathMatch) {
    slug = pathMatch[1]
    rewrite = url.clone()
    rewrite.pathname = pathMatch[2] || '/'
  } else if (root && host.endsWith(`.${root}`)) {
    slug = host.slice(0, -(root.length + 1))
  } else if (host.endsWith('.localhost')) {
    slug = host.slice(0, -'.localhost'.length)
  }
  slug ||= process.env.DEFAULT_TENANT_SLUG || 'ipe'

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-tenant-slug', slug)
  requestHeaders.set('x-pathname', url.pathname)

  return rewrite
    ? NextResponse.rewrite(rewrite, { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|tenants/|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)'],
}
