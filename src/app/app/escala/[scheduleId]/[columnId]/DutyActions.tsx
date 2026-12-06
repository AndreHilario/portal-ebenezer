'use client'

import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { DutyButtons } from '@/components/DutyCard'

/** Lembrete, destacar e compartilhar: botões grandes, sempre com texto e confirmação. */
export function DutyActions({ dutyKey, favorite, reminder, shareText }: { dutyKey: string; favorite: boolean; reminder: boolean; shareText: string }) {
  const [msg, setMsg] = useState('')
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: `${shareText}\n${location.href}` })
      else {
        await navigator.clipboard.writeText(`${shareText}\n${location.href}`)
        setMsg('Copiado! É só colar no WhatsApp.')
      }
    } catch {
      /* a pessoa cancelou */
    }
  }
  return (
    <div className="my-4 space-y-2">
      <DutyButtons d={{ key: dutyKey, favorite, reminder }} />
      <button type="button" onClick={share} className="btn btn-tinted w-full">
        <Share2 size={20} aria-hidden /> Compartilhar
      </button>
      <p role="status" className="text-center text-subhead font-bold text-success">
        {msg}
      </p>
    </div>
  )
}
