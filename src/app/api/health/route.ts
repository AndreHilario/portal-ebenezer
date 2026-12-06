import { container } from '@/server/container'

/** Health check (usado pelo keep-alive do plano gratuito). */
export async function GET() {
  const { db, dataSource } = container()
  const tenants = await db.tenants.list()
  return Response.json({ ok: true, dataSource, tenants: tenants.length, at: new Date().toISOString() }, { headers: { 'Cache-Control': 'no-store' } })
}
