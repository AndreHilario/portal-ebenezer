import { getTenant, requireCan } from '@/server/context'
import { Page } from '@/components/ui/Page'
import { ThemeForm } from './ThemeForm'

export const metadata = { title: 'Aparência' }

export default async function ThemePage() {
  await requireCan('theme.edit')
  const tenant = await getTenant()
  return (
    <Page title="Aparência" back={{ href: '/admin/mais', label: 'Mais' }}>
      <ThemeForm theme={tenant.theme} motto={tenant.motto} churchName={tenant.name} />
    </Page>
  )
}
