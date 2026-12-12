import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // O store de dados do modo mock é lido/gravado em disco; nada de cache estático para páginas autenticadas.
  poweredByHeader: false,
  // 90 para o logo do tenant (traço fino, perde nitidez no padrão 75)
  images: { qualities: [75, 90] },
}

export default nextConfig
