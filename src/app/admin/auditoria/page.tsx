import { getTenant, requireCan } from '@/server/context'
import { recentAudit } from '@/server/services/content'
import { Page } from '@/components/ui/Page'
import { Row, Section } from '@/components/ui/List'

export const metadata = { title: 'Histórico' }

const ACTIONS: Record<string, string> = {
  create: 'criou', update: 'editou', delete: 'excluiu', publish: 'publicou', unpublish: 'despublicou',
  roles: 'alterou papéis de', links: 'alterou vínculos de', invite: 'gerou convite para', template: 'alterou o modelo de',
}
const ENTITIES: Record<string, string> = {
  person: 'pessoa', schedule: 'escala', ministry: 'ministério', category: 'sala/equipe', announcement: 'aviso', site: 'site', theme: 'aparência',
}

export default async function AuditPage() {
  await requireCan('roles.manage')
  const tenant = await getTenant()
  const list = await recentAudit(100)
  const fmt = (iso: string) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: tenant.timezone }).format(new Date(iso))
  return (
    <Page title="Histórico" back={{ href: '/admin/mais', label: 'Mais' }}>
      <Section footer="Últimas 100 alterações.">
        {list.length === 0 && <Row title="Nada registrado ainda" />}
        {list.map((a) => (
          <Row key={a.id} title={`${a.actor} ${ACTIONS[a.action] ?? a.action} ${ENTITIES[a.entity] ?? a.entity}`} subtitle={fmt(a.at)} />
        ))}
      </Section>
    </Page>
  )
}
