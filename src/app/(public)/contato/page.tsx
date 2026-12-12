import { Mail, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react'
import { getTenant } from '@/server/context'
import { Page } from '@/components/ui/Page'
import { SocialLinks } from '@/components/SocialLinks'
import { CopyButton } from '@/components/CopyButton'
import { FacadePhoto, Landmarks, StepTitle } from '@/components/public/Visit'
import { ContactForm } from './ContactForm'
import { MapEmbed } from './MapEmbed'

export const metadata = { title: 'Como chegar' }

export default async function ContactPage() {
  const tenant = await getTenant()
  const s = tenant.settings
  const q = encodeURIComponent(s.mapsQuery || s.address)
  const wa = s.whatsapp.replace(/\D/g, '')
  const routeHref = `https://www.google.com/maps/dir/?api=1&destination=${q}`
  const wazeHref = `https://waze.com/ul?q=${q}&navigate=yes`
  const arrival = s.arrival
  let step = 0

  return (
    <Page title="Como chegar" header="compact">
      <p className="lede text-fg-2">Em poucos passos você chega até nós. Se precisar, é só chamar: vamos ajudar com prazer.</p>

      <StepTitle n={++step} id="endereco">
        O endereço
      </StepTitle>
      <div className="card overflow-hidden">
        <MapEmbed query={q} place={tenant.shortName} routeHref={routeHref} wazeHref={wazeHref} />
        <div className="flex items-start gap-3 p-4">
          <MapPin size={24} className="mt-0.5 shrink-0 text-accent" aria-hidden />
          <p className="text-body">{s.address}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2">
        <a className="btn btn-filled" href={routeHref} target="_blank" rel="noopener noreferrer">
          <Navigation size={20} aria-hidden /> Abrir no Google Maps
        </a>
        <a className="btn btn-tinted" href={wazeHref} target="_blank" rel="noopener noreferrer">
          <Navigation size={20} aria-hidden /> Abrir no Waze
        </a>
        <CopyButton text={s.address} label="Copiar endereço" className="!min-h-[52px] !text-callout" />
      </div>

      {arrival && (
        <section aria-labelledby="fachada">
          <StepTitle n={++step} id="fachada">
            Procure esta fachada
          </StepTitle>
          <FacadePhoto arrival={arrival} />
          {arrival.landmarks.length > 0 && (
            <div className="card mt-4 p-4">
              <p className="mb-3 text-subhead font-bold text-fg-2">Pontos para reconhecer</p>
              <Landmarks items={arrival.landmarks} />
            </div>
          )}
        </section>
      )}

      {(wa || s.phone || s.email) && (
        <section aria-labelledby="fale">
          <StepTitle n={++step} id="fale">
            Ficou em dúvida? Fale com a gente
          </StepTitle>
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
        </section>
      )}

      <h2 className="section-title">Mande uma mensagem</h2>
      <ContactForm />

      <SocialLinks socials={s.socials} />
    </Page>
  )
}
