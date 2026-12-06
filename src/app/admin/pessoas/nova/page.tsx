import { requireCan } from '@/server/context'
import { Page } from '@/components/ui/Page'
import { PersonForm } from '../PersonForm'

export const metadata = { title: 'Nova pessoa' }

export default async function NewPersonPage() {
  await requireCan('people.view')
  return (
    <Page title="Nova pessoa" back={{ href: '/admin/pessoas', label: 'Pessoas' }}>
      <PersonForm />
      <p className="mx-4 mt-3 text-footnote text-fg-2">
        Depois de salvar você poderá definir papéis (admin, líder) e os ministérios/funções da pessoa. Sem senha, o sistema gera um link de convite para ela criar o próprio acesso.
      </p>
    </Page>
  )
}
