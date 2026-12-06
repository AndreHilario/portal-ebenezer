import { getTenant, requireCan } from '@/server/context'
import { Page } from '@/components/ui/Page'
import { SiteForm } from './SiteForm'

export const metadata = { title: 'Site público' }

export default async function SitePage() {
  await requireCan('site.edit')
  const tenant = await getTenant()
  return (
    <Page title="Site público" back={{ href: '/admin/mais', label: 'Mais' }}>
      <SiteForm tenant={{ name: tenant.name, shortName: tenant.shortName, settings: tenant.settings }} />
    </Page>
  )
}
