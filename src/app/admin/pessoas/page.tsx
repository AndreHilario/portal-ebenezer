import Link from 'next/link'
import { UserPlus } from 'lucide-react'
import { getTenant, requireCan } from '@/server/context'
import { db } from '@/server/services/base'
import { listPeople } from '@/server/services/people'
import { Page } from '@/components/ui/Page'
import { PeopleList } from './PeopleList'

export const metadata = { title: 'Pessoas' }

export default async function PeopleAdmin() {
  await requireCan('people.view')
  const tenant = await getTenant()
  const [people, ministries] = await Promise.all([listPeople(), db().list(tenant.id, 'ministries')])

  return (
    <Page
      title="Pessoas"
      subtitle={`${people.length} cadastradas`}
      actions={
        <Link href="/admin/pessoas/nova" className="btn btn-filled btn-sm">
          <UserPlus size={16} aria-hidden /> Nova
        </Link>
      }
    >
      <PeopleList
        people={people.map((p) => ({
          id: p.id,
          name: p.name,
          email: p.email,
          hasLogin: !!p.passwordHash,
          inactive: p.status === 'inactive',
          isAdmin: p.roles.some((r) => r.role === 'church_admin'),
          leads: p.roles.filter((r) => r.role === 'ministry_leader').map((r) => ministries.find((m) => m.id === r.ministryId)?.name ?? ''),
          ministryIds: [...new Set(p.links.map((l) => l.ministryId))],
        }))}
        ministries={ministries.sort((a, b) => a.sort - b.sort).map((m) => ({ id: m.id, name: m.name, color: m.color }))}
      />
    </Page>
  )
}
