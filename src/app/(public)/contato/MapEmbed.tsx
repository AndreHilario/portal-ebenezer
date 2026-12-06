'use client'

import { useState } from 'react'
import { Map } from 'lucide-react'

/** O mapa só carrega ao tocar: economiza internet em conexões fracas. */
export function MapEmbed({ query }: { query: string }) {
  const [show, setShow] = useState(false)
  if (!show)
    return (
      <button type="button" onClick={() => setShow(true)} className="grid h-44 w-full place-items-center bg-surface-2 text-accent">
        <span className="flex flex-col items-center gap-2 text-callout font-bold">
          <Map size={36} aria-hidden />
          Mostrar o mapa aqui
        </span>
      </button>
    )
  return <iframe title="Mapa da igreja" src={`https://www.google.com/maps?q=${query}&output=embed`} className="h-64 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
}
