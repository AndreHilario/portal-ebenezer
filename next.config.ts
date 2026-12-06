import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // O store de dados do modo mock é lido/gravado em disco; nada de cache estático para páginas autenticadas.
  poweredByHeader: false,
}

export default nextConfig
