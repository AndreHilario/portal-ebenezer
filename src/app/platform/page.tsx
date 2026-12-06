import { requireCan } from '@/server/context'
import { container } from '@/server/container'
import { Page } from '@/components/ui/Page'
import { Row, Section } from '@/components/ui/List'

export const metadata = { title: 'Plataforma' }

/** Super admin: visão das igrejas. Criação self-service de igrejas entra na fase SaaS. */
export default async function PlatformPage() {
  await requireCan('platform.access')
  const { db, dataSource } = container()
  const tenants = await db.tenants.list()
  const rows = await Promise.all(
    tenants.map(async (t) => ({
      t,
      people: (await db.list(t.id, 'people')).length,
      schedules: (await db.list(t.id, 'schedules')).length,
    })),
  )
  return (
    <Page title="Plataforma" subtitle={`Fonte de dados: ${dataSource}`} back={{ href: '/admin/mais', label: 'Mais' }}>
      <Section title="Igrejas" footer="Para abrir outra igreja, acesse {slug}.localhost:3000 ou /t/{slug}.">
        {rows.map(({ t, people, schedules }) => (
          <Row key={t.id} title={t.name} subtitle={`/${t.slug} · ${people} pessoas · ${schedules} escalas · ${t.timezone}`} trailing={<span className="size-3 rounded-full inline-block" style={{ background: t.theme.primary }} />} />
        ))}
      </Section>
    </Page>
  )
}
