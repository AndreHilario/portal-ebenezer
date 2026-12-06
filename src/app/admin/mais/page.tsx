import { Building2, FileClock, Globe, Inbox, LogOut, Megaphone, Palette, Smartphone, Users } from 'lucide-react'
import { getThemeMode, getUiPrefs, requireCan } from '@/server/context'
import { actorName, can } from '@/server/domain/permissions'
import { Page } from '@/components/ui/Page'
import { IconTile, Row, Section } from '@/components/ui/List'
import { AppearancePrefs } from '@/components/AppearancePrefs'
import { logoutAction } from '@/app/entrar/actions'

export const metadata = { title: 'Mais' }

export default async function MorePage() {
  const actor = await requireCan('admin.access')
  return (
    <Page title="Mais" subtitle={`${actorName(actor)}${actor.kind === 'superadmin' ? ' · Super admin' : ''}`}>
      <Section title="Igreja">
        <Row href="/admin/ministerios" leading={<IconTile color="var(--p-600)"><Users size={17} /></IconTile>} title="Ministérios, salas e funções" />
        <Row href="/admin/avisos" leading={<IconTile color="#E08E0B"><Megaphone size={17} /></IconTile>} title="Avisos" />
        {can(actor, 'contact.read') && <Row href="/admin/contatos" leading={<IconTile color="#5B6BD5"><Inbox size={17} /></IconTile>} title="Contatos e pedidos de oração" />}
      </Section>

      {can(actor, 'site.edit') && (
        <Section title="Site e marca">
          <Row href="/admin/site" leading={<IconTile color="#2F80ED"><Globe size={17} /></IconTile>} title="Site público" subtitle="Quem somos, horários, endereço, redes" />
          <Row href="/admin/aparencia" leading={<IconTile color="#C2410C"><Palette size={17} /></IconTile>} title="Aparência" subtitle="Cores, logo e banner" />
          <Row href="/admin/auditoria" leading={<IconTile color="#6B7280"><FileClock size={17} /></IconTile>} title="Histórico de alterações" />
        </Section>
      )}

      {can(actor, 'platform.access') && (
        <Section title="Plataforma">
          <Row href="/platform" leading={<IconTile color="#111827"><Building2 size={17} /></IconTile>} title="Igrejas (super admin)" />
        </Section>
      )}

      {actor.kind === 'person' && (
        <Section>
          <Row href="/app" leading={<IconTile color="var(--p-500)"><Smartphone size={17} /></IconTile>} title="Ver o app como membro" />
        </Section>
      )}

      <AppearancePrefs initialMode={await getThemeMode()} initialPrefs={await getUiPrefs()} savedInAccount={actor.kind === 'person'} />

      <form action={logoutAction} className="mt-8">
        <button className="btn btn-danger w-full" type="submit">
          <LogOut size={18} aria-hidden /> Sair
        </button>
      </form>
    </Page>
  )
}
