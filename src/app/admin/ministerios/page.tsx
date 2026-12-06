import { getTenant, requireCan } from '@/server/context'
import { can } from '@/server/domain/permissions'
import { db } from '@/server/services/base'
import { Page } from '@/components/ui/Page'
import { IconTile, Row, Section } from '@/components/ui/List'
import { Icon } from '@/components/ui/Icon'
import { MinistryForm } from './MinistryForm'

export const metadata = { title: 'Ministérios' }

export default async function MinistriesAdmin() {
  const actor = await requireCan('admin.access')
  const tenant = await getTenant()
  const [ministries, categories, links] = await Promise.all([
    db().list(tenant.id, 'ministries'),
    db().list(tenant.id, 'categories', (c) => !c.archived),
    db().list(tenant.id, 'links'),
  ])

  return (
    <Page title="Ministérios" back={{ href: '/admin/mais', label: 'Mais' }}>
      <Section>
        {ministries
          .sort((a, b) => a.sort - b.sort)
          .map((m) => {
            const nCat = categories.filter((c) => c.ministryId === m.id).length
            const nPeople = new Set(links.filter((l) => l.ministryId === m.id).map((l) => l.personId)).size
            return (
              <Row
                key={m.id}
                href={can(actor, 'ministry.edit', { ministryId: m.id }) ? `/admin/ministerios/${m.id}` : undefined}
                leading={<IconTile color={m.color}><Icon name={m.icon} size={17} /></IconTile>}
                title={m.name}
                subtitle={[`${nPeople} pessoas`, nCat ? `${nCat} salas/equipes` : null, m.columnMode === 'weeks' ? 'escala semanal' : 'escala por domingo'].filter(Boolean).join(' · ')}
              />
            )
          })}
      </Section>

      {can(actor, 'ministry.create') && (
        <>
          <h2 className="section-title">Novo ministério</h2>
          <MinistryForm />
        </>
      )}
    </Page>
  )
}
