import { Section, Row, IconTile } from '@/components/ui/List'
import type { TenantSettings } from '@/server/domain/types'

/**
 * Logos das redes (desenho simplificado dos símbolos oficiais, em branco sobre a cor da rede).
 * O lucide não traz mais ícones de marca, por isso ficam em SVG aqui. Sempre com o nome ao lado.
 */
const props = { width: 22, height: 22, viewBox: '0 0 24 24', 'aria-hidden': true } as const

const InstagramLogo = () => (
  <svg {...props} fill="none" stroke="currentColor" strokeWidth={2.2}>
    <rect x="3" y="3" width="18" height="18" rx="5.2" />
    <circle cx="12" cy="12" r="4.1" />
    <circle cx="17.3" cy="6.7" r="1.15" fill="currentColor" stroke="none" />
  </svg>
)

const YouTubeLogo = () => (
  <svg {...props} fill="currentColor">
    <path d="M9.6 7.8v8.4L16.8 12z" />
  </svg>
)

const SpotifyLogo = () => (
  <svg {...props} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
    <path d="M5.6 9.2c4.2-1.3 8.9-.9 12.6 1.2" />
    <path d="M6.6 12.6c3.4-1 7-.6 10 1" />
    <path d="M7.5 15.8c2.6-.7 5.2-.4 7.5.8" />
  </svg>
)

const FacebookLogo = () => (
  <svg {...props} fill="currentColor">
    <path d="M13.4 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.7v3h2.6V21z" />
  </svg>
)

const SOCIAL = [
  {
    key: 'instagram',
    label: 'Instagram',
    background: 'radial-gradient(circle at 30% 107%, #FDF497 0%, #FDF497 5%, #FD5949 45%, #D6249F 60%, #285AEB 90%)',
    Logo: InstagramLogo,
  },
  { key: 'youtube', label: 'YouTube', background: '#E62117', Logo: YouTubeLogo },
  { key: 'spotify', label: 'Spotify · Podcast', background: '#1DB954', Logo: SpotifyLogo },
  { key: 'facebook', label: 'Facebook', background: '#1877F2', Logo: FacebookLogo },
] as const

export function SocialLinks({ socials }: { socials: TenantSettings['socials'] }) {
  const items = SOCIAL.filter((s) => socials[s.key])
  if (!items.length) return null
  return (
    <Section title="Redes e mídias">
      {items.map(({ key, label, background, Logo }) => (
        <Row
          key={key}
          href={socials[key]}
          external
          leading={
            <IconTile color={background}>
              <Logo />
            </IconTile>
          }
          title={label}
          subtitle={key === 'instagram' ? '@' + (socials.instagram ?? '').replace(/\/$/, '').split('/').pop() : undefined}
        />
      ))}
    </Section>
  )
}
