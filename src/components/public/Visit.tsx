import Image from 'next/image'
import { MapPin } from 'lucide-react'
import clsx from 'clsx'
import type { TenantArrival } from '@/server/domain/types'

/** Foto da fachada em forma de seixo, com selo "É aqui" (selo em superfície sólida: contraste garantido). */
export function FacadePhoto({ arrival, priority = false, badge = 'É aqui!' }: { arrival: TenantArrival; priority?: boolean; badge?: string }) {
  return (
    <figure className="photo-stone mr-2.5">
      <div className="photo-frame relative aspect-[640/459] bg-surface-2">
        <Image src={arrival.photoUrl} alt={arrival.photoAlt} fill priority={priority} sizes="(max-width: 640px) 100vw, 640px" className="object-cover" />
        {badge && (
          <figcaption className="absolute left-3 top-3 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-callout font-bold text-fg shadow-[var(--shadow-md)]">
            <MapPin size={18} className="text-accent" aria-hidden /> {badge}
          </figcaption>
        )}
      </div>
    </figure>
  )
}

/** Pontos de referência numerados como pedras no caminho. */
export function Landmarks({ items, className }: { items: string[]; className?: string }) {
  if (!items.length) return null
  return (
    <ol className={clsx('space-y-3', className)}>
      {items.map((t, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="step-stone !size-9 !text-callout" aria-hidden>
            {i + 1}
          </span>
          <span className="pt-1 text-body">{t}</span>
        </li>
      ))}
    </ol>
  )
}

/** Título de passo com pedra numerada ("1 · O endereço"). */
export function StepTitle({ n, id, children }: { n: number; id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mb-3 mt-8 flex items-center gap-3 font-display text-title2 font-semibold">
      <span className="step-stone" aria-hidden>
        {n}
      </span>
      <span>
        <span className="sr-only">Passo {n}: </span>
        {children}
      </span>
    </h2>
  )
}
