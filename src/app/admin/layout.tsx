import { TabBar } from '@/components/ui/TabBar'
import { requireCan } from '@/server/context'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireCan('admin.access')
  return (
    <>
      {children}
      <TabBar
        items={[
          { href: '/admin', label: 'Painel', icon: 'grid' },
          { href: '/admin/escalas', label: 'Escalas', icon: 'calendar' },
          { href: '/admin/pessoas', label: 'Pessoas', icon: 'users' },
          { href: '/admin/mais', label: 'Mais', icon: 'settings' },
        ]}
      />
    </>
  )
}
