import { CalendarPlus, LogOut, Shield } from 'lucide-react'
import { headers } from 'next/headers'
import { getTenant, getThemeMode, getUiPrefs, requireMember } from '@/server/context'
import { can } from '@/server/domain/permissions'
import { db } from '@/server/services/base'
import { Page } from '@/components/ui/Page'
import { Avatar, IconTile, Row, Section } from '@/components/ui/List'
import { Icon } from '@/components/ui/Icon'
import { AppearancePrefs } from '@/components/AppearancePrefs'
import { logoutAction } from '@/app/entrar/actions'
import { PrefsForm } from './PrefsForm'
import { CopyButton } from '@/components/CopyButton'

export const metadata = { title: 'Perfil' }

export default async function ProfilePage() {
  const actor = await requireMember()
  const tenant = await getTenant()
  const p = actor.person
  const [links, ministries, categories, functions] = await Promise.all([
    db().list(tenant.id, 'links', (l) => l.personId === p.id),
    db().list(tenant.id, 'ministries'),
    db().list(tenant.id, 'categories'),
    db().list(tenant.id, 'functions'),
  ])
  const h = await headers()
  const origin = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`
  const icsUrl = `${origin}/api/ics/${p.icsToken}`
  const byMinistry = ministries
    .map((m) => ({ m, links: links.filter((l) => l.ministryId === m.id) }))
    .filter((x) => x.links.length)

  return (
    <Page title="Perfil">
      <div className="card flex items-center gap-4 p-4">
        <Avatar name={p.name} size={60} />
        <div className="min-w-0">
          <p className="font-display text-title3 font-semibold">{p.name}</p>
          <p className="break-all text-callout text-fg-2">{p.email}</p>
        </div>
      </div>

      {/* leitura e aparência primeiro: é o que mais ajuda quem tem dificuldade para ler */}
      <div id="preferencias" className="scroll-mt-24">
        <AppearancePrefs initialMode={await getThemeMode()} initialPrefs={await getUiPrefs()} savedInAccount={true} />
      </div>

      {can(actor, 'admin.access') && (
        <Section title="Liderança">
          <Row href="/admin" leading={<IconTile color="var(--p-800)"><Shield size={18} /></IconTile>} title="Painel de liderança" subtitle="Montar e publicar escalas" />
        </Section>
      )}

      <Section title="Meus ministérios" footer="Para mudar seus ministérios ou funções, fale com o líder.">
        {byMinistry.length === 0 && <Row title="Você ainda não está em nenhum ministério" />}
        {byMinistry.map(({ m, links }) => (
          <Row
            key={m.id}
            href={m.space?.enabled ? `/app/ministerio/${m.slug}` : undefined}
            leading={<IconTile color={m.color}><Icon name={m.icon} size={17} /></IconTile>}
            title={m.name}
            subtitle={links
              .map((l) =>
                [categories.find((c) => c.id === l.categoryId)?.name, l.functionIds.map((f) => functions.find((x) => x.id === f)?.name).filter(Boolean).join(', ')]
                  .filter(Boolean)
                  .join(' · '),
              )
              .join(' | ')}
          />
        ))}
      </Section>

      <h2 className="section-title">Lembretes e contato</h2>
      <PrefsForm reminders={p.reminders} phone={p.phone ?? ''} />

      <Section title="Calendário do celular" footer="Assine este link no Google Agenda ou no Calendário do iPhone para ver suas escalas lá (atualiza sozinho).">
        <div className="flex items-center gap-2 px-4 py-3">
          <CalendarPlus size={20} className="shrink-0 text-accent" aria-hidden />
          <code className="min-w-0 flex-1 break-all text-footnote text-fg-2">{icsUrl}</code>
          <CopyButton text={icsUrl} />
        </div>
        <Row href={icsUrl.replace(/^https?:/, 'webcal:')} external title="Assinar no iPhone / Mac" />
      </Section>

      <form action={logoutAction} className="mt-8">
        <button className="btn btn-danger w-full" type="submit">
          <LogOut size={18} aria-hidden /> Sair
        </button>
      </form>
    </Page>
  )
}
