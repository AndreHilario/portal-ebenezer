import Link from 'next/link'
import { Home } from 'lucide-react'
import { Page } from '@/components/ui/Page'

export default function NotFound() {
  return (
    <Page title="Página não encontrada" header="compact">
      <p className="text-body">Talvez o link tenha mudado. Vamos voltar para um lugar conhecido?</p>
      <Link href="/" className="btn btn-filled mt-6 w-full">
        <Home size={20} aria-hidden /> Voltar ao início
      </Link>
    </Page>
  )
}
