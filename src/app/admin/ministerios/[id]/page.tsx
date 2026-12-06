import { notFound } from 'next/navigation'
import { requireCan } from '@/server/context'
import { getMinistryBundle } from '@/server/services/ministries'
import { Page } from '@/components/ui/Page'
import { MinistryForm } from '../MinistryForm'
import { CategoriesEditor, FunctionsEditor, TemplateEditor } from './Editors'
import { SpaceForm } from './SpaceForm'

export default async function MinistryPage({ params }: PageProps<'/admin/ministerios/[id]'>) {
  const { id } = await params
  await requireCan('ministry.edit', { ministryId: id })
  const b = await getMinistryBundle(id)
  if (!b) notFound()
  const { ministry, categories, functions } = b

  return (
    <Page title={ministry.name} back={{ href: '/admin/ministerios', label: 'Ministérios' }}>
      <MinistryForm initial={{ id: ministry.id, name: ministry.name, description: ministry.description, color: ministry.color, columnMode: ministry.columnMode }} />

      <h2 className="section-title">Espaço do ministério</h2>
      <SpaceForm ministryId={ministry.id} space={ministry.space} />

      <h2 className="section-title">Salas / equipes</h2>
      <CategoriesEditor ministryId={ministry.id} categories={categories} />

      <h2 className="section-title">Funções</h2>
      <FunctionsEditor ministryId={ministry.id} functions={functions.map((f) => ({ id: f.id, name: f.name }))} />

      <h2 className="section-title">Modelo da escala (linhas)</h2>
      <TemplateEditor ministryId={ministry.id} rows={ministry.rowTemplate} functions={functions.map((f) => ({ id: f.id, name: f.name }))} />
    </Page>
  )
}
