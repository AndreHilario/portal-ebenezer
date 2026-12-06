'use client'

import { useState } from 'react'
import { Share2 } from 'lucide-react'

/** Compartilhar (opcional, nunca automático). Sem suporte do aparelho, copia o texto. */
export function ShareButton({ text }: { text: string }) {
  const [msg, setMsg] = useState('')
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        setMsg('Texto copiado. É só colar onde quiser.')
      }
    } catch {
      /* a pessoa cancelou */
    }
  }
  return (
    <>
      <button type="button" onClick={share} className="btn btn-filled">
        <Share2 size={20} aria-hidden /> Compartilhar
      </button>
      <p role="status" className="text-center text-subhead font-bold text-success">
        {msg}
      </p>
    </>
  )
}
