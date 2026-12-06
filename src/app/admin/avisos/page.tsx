import { Pin, Trash2 } from 'lucide-react'
import { getTenant, requireCan } from '@/server/context'
import { can } from '@/server/domain/permissions'
import { db } from '@/server/services/base'
import { listAnnouncements } from '@/server/services/content'
import { Page } from '@/components/ui/Page'
import { AnnouncementForm } from './AnnouncementForm'
import { deleteAnnouncementAction } from '../actions'

export const metadata = { title: 'Avisos' }

export default async function AnnouncementsAdmin({ searchParams }: PageProps<'/admin/avisos'>) {
  const sp = await searchParams
  const actor = await requireCan('admin.access')
  const tenant = await getTenant()
  const [list, ministries] = await Promise.all([listAnnouncements({ all: true }), db().list(tenant.id, 'ministries')])
  const audiences = [
    ...(can(actor, 'announcement.send') ? [{ id: 'all', name: 'Toda a igreja' }] : []),
    ...ministries.filter((m) => can(actor, 'announcement.send', { ministryId: m.id })).map((m) => ({ id: m.id, name: m.name })),
  ]
  const mname = (id: string) => ministries.find((m) => m.id === id)?.name

  return (
    <Page title="Avisos" back={{ href: '/admin/mais', label: 'Mais' }}>
      {sp.enviado && <p className="mb-3 rounded-[var(--radius-sm)] bg-accent-soft px-3 py-2 text-subhead text-on-accent-soft">Aviso enviado: os membros veem no app em Notificações e Avisos.</p>}
      <h2 className="section-title !mt-0">Novo aviso</h2>
      <AnnouncementForm audiences={audiences} />

      <h2 className="section-title">Publicados</h2>
      <div className="space-y-2.5">
        {list.map((a) => {
          const editable = can(actor, 'announcement.send', a.audience.type === 'ministry' ? { ministryId: a.audience.ministryId } : {})
          return (
            <article key={a.id} className="card p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-footnote font-semibold text-accent">
                    {a.pinned && <Pin size={12} aria-label="Fixado" />}
                    {a.audience.type === 'all' ? 'Toda a igreja' : mname(a.audience.ministryId)}
                    {a.isPublic && <span className="rounded-full bg-accent-soft px-2 text-caption text-on-accent-soft">no site</span>}
                    {a.expiresAt && <span className="text-fg-3">até {a.expiresAt.split('-').reverse().join('/')}</span>}
                  </p>
                  <h3 className="text-headline font-semibold">{a.title}</h3>
                  <p className="line-clamp-3 text-subhead text-fg-2">{a.body}</p>
                </div>
                {editable && (
                  <form action={deleteAnnouncementAction.bind(null, a.id)}>
                    <button type="submit" className="grid size-9 place-items-center rounded-full bg-danger/10 text-danger" aria-label="Excluir aviso">
                      <Trash2 size={16} />
                    </button>
                  </form>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </Page>
  )
}
