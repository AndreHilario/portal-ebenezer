import clsx from 'clsx'
import type { TenantMotto } from '@/server/domain/types'

/**
 * Versículo-lema como texto real (figure + blockquote + cite), com leitura por extenso
 * da referência para leitor de tela. Variantes: header expandido, login e telas de gratidão.
 */
export function MottoVerse({
  motto,
  variant = 'expanded',
  className,
}: {
  motto: TenantMotto
  variant?: 'expanded' | 'login' | 'display'
  className?: string
}) {
  if (!motto.enabled) return null
  const ref = `${motto.reference}${motto.bibleVersion ? ` · ${motto.bibleVersion}` : ''}`
  return (
    <figure className={clsx('motto', variant === 'login' && 'text-center', className)} lang="pt-BR">
      <blockquote>
        <p
          className={clsx(
            'font-display italic [text-wrap:balance]',
            variant === 'display' ? 'text-title1' : 'text-motto',
            'text-verse',
          )}
        >
          <span aria-hidden>“</span>
          {motto.text}
          <span aria-hidden>”</span>
        </p>
      </blockquote>
      <figcaption className="eyebrow mt-1 text-verse-ref">
        <cite className="not-italic" aria-label={motto.referenceSpoken}>
          {ref}
        </cite>
      </figcaption>
    </figure>
  )
}

/** Marca d'água de pedras empilhadas (memorial de Ebenézer). Decorativa. */
export function StonesMark({ className, size = 120 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden focusable="false">
      <g fill="currentColor">
        <path d="M14 104c0-11 19-18 46-18s46 7 46 18-19 13-46 13-46-2-46-13Z" />
        <path d="M24 80c1-10 16-16 37-16 22 0 37 6 37 15s-15 13-37 13c-21 0-38-3-37-12Z" />
        <path d="M36 57c2-9 12-14 26-14 15 0 25 5 25 13s-11 12-26 12c-14 0-26-3-25-11Z" />
        <path d="M47 36c1-7 7-11 15-11 9 0 15 4 15 10s-7 10-16 10c-8 0-15-3-14-9Z" />
      </g>
    </svg>
  )
}
