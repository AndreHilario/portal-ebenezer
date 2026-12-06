import 'server-only'
import { z } from 'zod'

const schema = z.object({
  DATA_SOURCE: z.enum(['mock', 'supabase']).default('mock'),
  NEXT_PUBLIC_DEMO_MODE: z.enum(['true', 'false']).default('false'),
  ALLOW_DEMO_IN_PRODUCTION: z.string().optional(),
  MOCK_PERSIST: z.enum(['memory', 'file']).default('file'),
  MOCK_NOW: z.string().optional(),
  SESSION_SECRET: z.string().min(16, 'SESSION_SECRET precisa de 16+ caracteres'),
  SUPERADMIN_EMAIL: z.string().email(),
  SUPERADMIN_PASSWORD: z.string().min(8, 'SUPERADMIN_PASSWORD precisa de 8+ caracteres'),
  SUPERADMIN_NAME: z.string().default('Super Admin'),
  ROOT_DOMAIN: z.string().optional(),
  DEFAULT_TENANT_SLUG: z.string().default('ipe'),
})

function load() {
  const parsed = schema.safeParse(process.env)
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n')
    throw new Error(`Variáveis de ambiente inválidas (veja .env.example):\n${msg}`)
  }
  const env = parsed.data
  if (env.DATA_SOURCE === 'supabase') {
    throw new Error('DATA_SOURCE=supabase ainda não está implementado. Use DATA_SOURCE=mock (ver docs/07-roadmap.md).')
  }
  if (
    env.DATA_SOURCE === 'mock' &&
    process.env.VERCEL_ENV === 'production' &&
    env.ALLOW_DEMO_IN_PRODUCTION !== 'true'
  ) {
    throw new Error('DATA_SOURCE=mock em produção exige ALLOW_DEMO_IN_PRODUCTION=true.')
  }
  return env
}

export const env = load()
