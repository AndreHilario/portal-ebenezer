import { TabBar } from '@/components/ui/TabBar'
import { getActor } from '@/server/context'

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const actor = await getActor()
  return (
    <>
      {children}
      <TabBar
        items={[
          { href: '/', label: 'Início', icon: 'home', exact: true },
          { href: '/contato', label: 'Como chegar', icon: 'map' },
          actor
            ? { href: actor.kind === 'superadmin' ? '/admin' : '/app', label: 'Minha área', icon: 'calendar' }
            : { href: '/entrar', label: 'Entrar', icon: 'user' },
        ]}
      />
    </>
  )
}
