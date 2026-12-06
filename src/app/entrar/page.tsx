import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getActor, getTenant } from '@/server/context'
import { ChevronLeft, ChevronRight, UserRound } from 'lucide-react'
import { AuthShell } from '@/components/ui/AuthShell'
import { DEMO_PASSWORD } from '@/mocks/personas'
import { demoPersonas } from '@/server/services/auth'
import { personaLoginAction } from './actions'
import { LoginForm } from './LoginForm'

export const metadata = { title: 'Entrar' }

export default async function LoginPage() {
  const [tenant, actor] = await Promise.all([getTenant(), getActor()])
  if (actor) redirect(actor.kind === 'superadmin' ? '/admin' : '/app')
  const personas = demoPersonas()

  return (
    <AuthShell tenant={tenant}>
        <h1 className="mb-4 font-display text-title1 font-semibold">Entrar na área do membro</h1>
        <LoginForm />
        <p className="mt-5 text-callout text-fg-2">Primeira vez? Peça o link de convite ao líder do seu ministério.</p>

        {personas.length > 0 && (
          <section className="mt-8" aria-labelledby="demo-title">
            <h2 id="demo-title" className="section-title">
              Modo demonstração: entrar como
            </h2>
            <div className="inset-group">
              {personas.map((p) => (
                <form key={p.personId} action={personaLoginAction}>
                  <input type="hidden" name="personId" value={p.personId} />
                  <button type="submit" className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-surface-2">
                    <span className="pebble grid size-11 shrink-0 place-items-center bg-accent-soft text-on-accent-soft">
                      <UserRound size={20} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-bold">{p.title}</span>
                      <span className="block text-callout text-fg-2">{p.description}</span>
                    </span>
                    <ChevronRight size={22} className="text-accent" aria-hidden />
                  </button>
                </form>
              ))}
            </div>
            <p className="mx-1 mt-2 text-subhead text-fg-2">
              Ou entre pelo formulário com {personas.map((p) => p.email).join(', ')} e a senha <strong>{DEMO_PASSWORD}</strong>. Só aparece com dados falsos (DATA_SOURCE=mock).
            </p>
          </section>
        )}

        <Link href="/" className="btn btn-tinted mt-8 w-full">
          <ChevronLeft size={20} aria-hidden /> Voltar ao início
        </Link>
    </AuthShell>
  )
}
