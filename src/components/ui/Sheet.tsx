'use client'

import { Drawer } from 'vaul'
import { X } from 'lucide-react'

/**
 * Bottom sheet estilo iOS (alça de arraste, vidro espesso). Altura acompanha o
 * conteúdo até 92% da tela (detent "medium" adaptativo); `full` fixa em tela cheia.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  full = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  full?: boolean
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/35" />
        <Drawer.Content
          className={`glass-thick fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-2xl flex-col rounded-t-[var(--radius-xl)] outline-none ${full ? 'h-[92dvh]' : ''}`}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-fg-3/50" aria-hidden />
          <div className="flex items-start gap-3 px-5 pb-3 pt-3">
            <div className="min-w-0 flex-1">
              <Drawer.Title className="font-display text-title2 font-semibold">{title}</Drawer.Title>
              {description && <Drawer.Description className="mt-1 text-callout text-fg-2">{description}</Drawer.Description>}
            </div>
            {/* a alça de arraste não basta: sempre há um botão visível para fechar */}
            <Drawer.Close className="btn btn-tinted btn-sm shrink-0">
              <X size={18} strokeWidth={2.5} aria-hidden /> Fechar
            </Drawer.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
