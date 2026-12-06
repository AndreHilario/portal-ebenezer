'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import clsx from 'clsx'

export function CopyButton({ text, label = 'Copiar', className }: { text: string; label?: string; className?: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button
      type="button"
      className={clsx('btn btn-tinted btn-sm', className)}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
        } catch {
          const ta = document.createElement('textarea')
          ta.value = text
          document.body.appendChild(ta)
          ta.select()
          document.execCommand('copy')
          ta.remove()
        }
        setOk(true)
        setTimeout(() => setOk(false), 1800)
      }}
    >
      {ok ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      {ok ? 'Copiado' : label}
    </button>
  )
}
