import Link from 'next/link'
import { getTenant } from '@/server/context'
import { inviteInfo } from '@/server/services/auth'
import { InviteForm } from './InviteForm'
import { AuthShell } from '@/components/ui/AuthShell'

export const metadata = { title: 'Convite' }

export default async function InvitePage({ params }: PageProps<'/convite/[token]'>) {
  const { token } = await params
  const [tenant, info] = await Promise.all([getTenant(), inviteInfo(token)])

  return (
    <AuthShell tenant={tenant}>
      {info ? (
        <>
          <h1 className="font-display text-title1 font-semibold">Olá, {info.name.split(' ')[0]}! 👋</h1>
          <p className="mb-6 mt-2 text-body text-fg-2">
            A {tenant.shortName} convidou você para o app. Crie uma senha para ver as suas escalas.
          </p>
          <InviteForm token={token} email={info.email ?? ''} />
        </>
      ) : (
        <div className="card p-6 text-center">
          <h1 className="font-display text-title2 font-semibold">Este convite não vale mais</h1>
          <p className="mt-2 text-callout text-fg-2">Ele já foi usado ou foi trocado. Peça um novo link ao líder do seu ministério.</p>
          <Link href="/entrar" className="btn btn-tinted mt-4 w-full">Ir para o login</Link>
        </div>
      )}
    </AuthShell>
  )
}
