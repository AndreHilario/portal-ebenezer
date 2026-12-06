import { Check, HandHeart, Lock, Mail } from 'lucide-react'
import { getTenant, requireCan } from '@/server/context'
import { listContactRequests } from '@/server/services/content'
import { Page } from '@/components/ui/Page'
import { EmptyState } from '@/components/ui/List'
import { markContactDoneAction } from '../actions'

export const metadata = { title: 'Contatos' }

export default async function ContactsAdmin() {
  await requireCan('contact.read')
  const tenant = await getTenant()
  const list = await listContactRequests()
  const fmt = (iso: string) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: tenant.timezone }).format(new Date(iso))

  return (
    <Page title="Contatos" subtitle="Mensagens e pedidos de oração do site" back={{ href: '/admin/mais', label: 'Mais' }}>
      {list.length === 0 && <EmptyState icon={<Mail size={26} />} title="Nenhuma mensagem ainda" />}
      <div className="space-y-2.5">
        {list.map((c) => (
          <article key={c.id} className={`card p-4 ${c.status === 'done' ? 'opacity-60' : ''}`}>
            <p className="flex items-center gap-1.5 text-footnote font-semibold text-accent">
              {c.kind === 'prayer' ? <HandHeart size={14} aria-hidden /> : <Mail size={14} aria-hidden />}
              {c.kind === 'prayer' ? 'Pedido de oração' : 'Mensagem'}
              {c.isPrivate && (
                <span className="flex items-center gap-1 text-warning">
                  <Lock size={12} aria-hidden /> confidencial
                </span>
              )}
              <span className="ml-auto font-normal text-fg-3">{fmt(c.createdAt)}</span>
            </p>
            <p className="mt-1 text-headline font-semibold">{c.name}</p>
            {c.contact && <p className="text-subhead text-fg-2">{c.contact}</p>}
            <p className="mt-2 whitespace-pre-line text-body">{c.message}</p>
            {c.status === 'new' && (
              <form action={markContactDoneAction.bind(null, c.id)} className="mt-3">
                <button type="submit" className="btn btn-tinted btn-sm">
                  <Check size={15} aria-hidden /> Marcar como atendido
                </button>
              </form>
            )}
          </article>
        ))}
      </div>
    </Page>
  )
}
