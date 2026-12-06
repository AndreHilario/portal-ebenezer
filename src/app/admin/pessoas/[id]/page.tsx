import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { KeyRound, RefreshCw, Trash2 } from 'lucide-react'
import { getTenant, requireCan } from '@/server/context'
import { can } from '@/server/domain/permissions'
import { db } from '@/server/services/base'
import { getPerson } from '@/server/services/people'
import { dutiesFor } from '@/server/services/schedules'
import { shortDate, rangeLabel } from '@/server/domain/dates'
import { Page } from '@/components/ui/Page'
import { Row, Section } from '@/components/ui/List'
import { CopyButton } from '@/components/CopyButton'
import { PersonForm } from '../PersonForm'
import { RolesForm, LinksForm } from './Forms'
import { deletePersonAction, regenerateInviteAction } from '../../actions'

export default async function PersonPage({ params, searchParams }: PageProps<'/admin/pessoas/[id]'>) {
  const { id } = await params
  const sp = await searchParams
  const actor = await requireCan('people.view')
  const tenant = await getTenant()
  const p = await getPerson(id)
  if (!p) notFound()
  const [ministries, categories, functions, duties] = await Promise.all([
    db().list(tenant.id, 'ministries'),
    db().list(tenant.id, 'categories', (c) => !c.archived),
    db().list(tenant.id, 'functions'),
    dutiesFor(p.id),
  ])
  const canManage = can(actor, 'people.manage')
  const h = await headers()
  const origin = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`
  const inviteUrl = p.inviteToken ? `${origin}/convite/${p.inviteToken}` : null
  const linkable = ministries.filter((m) => can(actor, 'people.link', { ministryId: m.id })).sort((a, b) => a.sort - b.sort)
  const inviteMsg = inviteUrl
    ? `Olá, ${p.name.split(' ')[0]}! Este é o seu convite para o app da ${tenant.shortName}, onde você vê suas escalas: ${inviteUrl}`
    : ''

  return (
    <Page title={p.name} back={{ href: '/admin/pessoas', label: 'Pessoas' }}>
      {sp.criado && <p className="mb-3 rounded-[var(--radius-sm)] bg-accent-soft px-3 py-2 text-subhead text-on-accent-soft">Pessoa cadastrada. Agora defina ministérios e, se for o caso, o papel de líder.</p>}

      <PersonForm
        canManage={canManage}
        initial={{ id: p.id, name: p.name, email: p.email, phone: p.phone, status: p.status, hasLogin: !!p.passwordHash }}
      />

      {canManage && (
        <Section
          title="Acesso ao app"
          footer={p.passwordHash ? 'A pessoa já tem senha. Para trocar, defina uma nova senha acima ou gere um novo convite.' : 'Envie o link pelo WhatsApp: a pessoa cria a própria senha.'}
        >
          {inviteUrl ? (
            <div className="space-y-2 px-4 py-3">
              <p className="flex items-center gap-2 text-subhead"><KeyRound size={16} className="text-accent" aria-hidden /> Link de convite</p>
              <code className="block break-all rounded-[var(--radius-xs)] bg-surface-2 px-2 py-1.5 text-footnote">{inviteUrl}</code>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={inviteUrl} label="Copiar link" />
                <a className="btn btn-tinted btn-sm" href={`https://wa.me/${p.phone ? '55' + p.phone.replace(/\D/g, '').replace(/^55/, '') : ''}?text=${encodeURIComponent(inviteMsg)}`} target="_blank" rel="noopener noreferrer">
                  Enviar no WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <Row title={p.passwordHash ? 'Acesso ativo' : 'Sem convite'} />
          )}
          <form action={regenerateInviteAction.bind(null, p.id)}>
            <button type="submit" className="flex min-h-12 w-full items-center gap-2 px-4 text-left text-body text-accent">
              <RefreshCw size={16} aria-hidden /> {inviteUrl ? 'Gerar novo link' : 'Gerar link de convite'}
            </button>
          </form>
        </Section>
      )}

      {can(actor, 'roles.manage') && (
        <>
          <h2 className="section-title">Papéis</h2>
          <RolesForm
            personId={p.id}
            isAdmin={p.roles.some((r) => r.role === 'church_admin')}
            leaderOf={p.roles.filter((r) => r.role === 'ministry_leader').map((r) => r.ministryId!)}
            ministries={ministries.map((m) => ({ id: m.id, name: m.name }))}
          />
        </>
      )}

      <h2 className="section-title">Ministérios e funções</h2>
      <div className="space-y-3">
        {linkable.map((m) => (
          <LinksForm
            key={m.id}
            personId={p.id}
            ministry={{ id: m.id, name: m.name, color: m.color }}
            categories={categories.filter((c) => c.ministryId === m.id).sort((a, b) => a.sort - b.sort).map((c) => ({ id: c.id, name: c.name }))}
            functions={functions.filter((f) => f.ministryId === m.id).sort((a, b) => a.sort - b.sort).map((f) => ({ id: f.id, name: f.name }))}
            selected={p.links.filter((l) => l.ministryId === m.id).flatMap((l) => l.functionIds.map((f) => `${l.categoryId ?? '_'}:${f}`))}
          />
        ))}
      </div>

      {duties.length > 0 && (
        <Section title="Escalas publicadas">
          {duties.slice(-12).reverse().map((d) => (
            <Row key={d.key} title={`${d.ministryName} · ${d.endDate ? rangeLabel(d.date, d.endDate) : shortDate(d.date)}`} subtitle={d.roles.map((r) => r.label).join(', ')} />
          ))}
        </Section>
      )}

      {canManage && (
        <form action={deletePersonAction.bind(null, p.id)} className="mt-8">
          <button type="submit" className="btn btn-danger w-full">
            <Trash2 size={18} aria-hidden /> Excluir pessoa
          </button>
          <p className="mx-4 mt-1.5 text-footnote text-fg-2">Remove a pessoa e tira o nome dela de todas as escalas. Para apenas bloquear o acesso, marque como inativa.</p>
        </form>
      )}
    </Page>
  )
}
