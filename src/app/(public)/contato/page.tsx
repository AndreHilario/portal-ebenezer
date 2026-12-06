import { Mail, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react'
import { getTenant } from '@/server/context'
import { Page } from '@/components/ui/Page'
import { SocialLinks } from '@/components/SocialLinks'
import { CopyButton } from '@/components/CopyButton'
import { ContactForm } from './ContactForm'
import { MapEmbed } from './MapEmbed'

export const metadata = { title: 'Como chegar' }

export default async function ContactPage() {
  const tenant = await getTenant()
  const s = tenant.settings
  const q = encodeURIComponent(s.mapsQuery || s.address)
  const wa = s.whatsapp.replace(/\D/g, '')

  return (
    <Page title="Como chegar" header="compact">
      <div className="card overflow-hidden">
        <MapEmbed query={q} />
        <div className="flex items-start gap-3 p-4">
          <MapPin size={24} className="mt-0.5 shrink-0 text-accent" aria-hidden />
          <p className="text-body">{s.address}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2">
        <a className="btn btn-filled" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer">
          <Navigation size={20} aria-hidden /> Abrir no Google Maps
        </a>
        <a className="btn btn-tinted" href={`https://waze.com/ul?q=${q}&navigate=yes`} target="_blank" rel="noopener noreferrer">
          <Navigation size={20} aria-hidden /> Abrir no Waze
        </a>
        <CopyButton text={s.address} label="Copiar endereço" className="!min-h-[52px] !text-callout" />
      </div>

      {(wa || s.phone || s.email) && (
        <>
          <h2 className="section-title">Fale com a gente</h2>
          <div className="grid gap-2">
            {wa && (
              <a className="btn btn-tinted" href={`https://wa.me/${wa.length <= 11 ? '55' + wa : wa}`} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={20} aria-hidden /> Chamar no WhatsApp
              </a>
            )}
            {s.phone && (
              <a className="btn btn-tinted" href={`tel:${s.phone.replace(/\s/g, '')}`}>
                <Phone size={20} aria-hidden /> Ligar: {s.phone}
              </a>
            )}
            {s.email && (
              <a className="btn btn-tinted" href={`mailto:${s.email}`}>
                <Mail size={20} aria-hidden /> Mandar e-mail
              </a>
            )}
          </div>
        </>
      )}

      <h2 className="section-title">Mande uma mensagem</h2>
      <ContactForm />

      <SocialLinks socials={s.socials} />
    </Page>
  )
}
