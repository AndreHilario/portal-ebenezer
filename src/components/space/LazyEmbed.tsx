'use client'

import { useState } from 'react'
import { X } from 'lucide-react'

/**
 * Player/visualização externa (YouTube, Spotify, Drive) que só carrega depois do toque:
 * economiza dados no celular e não chama terceiros sem a pessoa pedir.
 */
export function LazyEmbed({
  src,
  title,
  label,
  icon,
  height,
  ratio,
  variant = 'tinted',
}: {
  src: string
  title: string
  label: string
  icon: React.ReactNode
  /** Altura fixa (px) ou proporção (ex.: 16/9). */
  height?: number
  ratio?: number
  variant?: 'tinted' | 'filled'
}) {
  const [open, setOpen] = useState(false)
  if (!open)
    return (
      <button type="button" className={`btn btn-${variant} w-full`} onClick={() => setOpen(true)}>
        {icon} {label}
      </button>
    )
  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] border border-line bg-surface-2">
      <iframe
        src={src}
        title={title}
        loading="lazy"
        allow="autoplay; encrypted-media; picture-in-picture; clipboard-write; fullscreen"
        allowFullScreen
        className="block w-full border-0"
        style={ratio ? { aspectRatio: String(ratio) } : { height }}
      />
      <button type="button" className="flex min-h-12 w-full items-center justify-center gap-2 text-callout font-bold text-accent" onClick={() => setOpen(false)}>
        <X size={20} aria-hidden /> Fechar {title.toLowerCase().startsWith('pasta') ? 'a pasta' : 'o player'}
      </button>
    </div>
  )
}
