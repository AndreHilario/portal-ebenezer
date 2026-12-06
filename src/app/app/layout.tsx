import { TabBar } from '@/components/ui/TabBar'
import { requireMember } from '@/server/context'
import { unreadCount } from '@/server/services/member'

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  await requireMember()
  const unread = await unreadCount()
  return (
    <>
      {children}
      <TabBar
        items={[
          { href: '/app', label: 'Início', icon: 'home' },
          { href: '/app/agenda', label: 'Escalas', icon: 'calendar', srLabel: 'Minhas escalas' },
          { href: '/app/avisos', label: 'Avisos', icon: 'megaphone', badge: unread, srLabel: 'Avisos' },
          { href: '/app/perfil', label: 'Perfil', icon: 'user' },
        ]}
      />
    </>
  )
}
