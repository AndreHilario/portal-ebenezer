'use client'

import { useFormStatus } from 'react-dom'
import clsx from 'clsx'
import type { ActionResult } from '@/server/services/base'

export function SubmitButton({ children, className, pendingText = 'Salvando…' }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className={clsx('btn btn-filled', className)}>
      {pending ? pendingText : children}
    </button>
  )
}

export function FormMessage({ state }: { state: ActionResult | null | undefined }) {
  if (!state?.message) return null
  return (
    <p
      role={state.ok ? 'status' : 'alert'}
      className={clsx(
        'rounded-[var(--radius-sm)] border-2 px-4 py-3 text-callout font-semibold',
        state.ok ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-danger bg-surface text-danger',
      )}
    >
      {state.message}
    </p>
  )
}

export function FieldError({ state, name }: { state: ActionResult | null | undefined; name: string }) {
  const msg = state?.errors?.[name]
  return msg ? <p className="ml-1 mt-1 text-footnote text-danger">{msg}</p> : null
}

export function Toggle({
  name,
  defaultChecked,
  checked,
  onChange,
  label,
  hint,
}: {
  name?: string
  defaultChecked?: boolean
  /** Uso controlado (fora de formulário). */
  checked?: boolean
  onChange?: (v: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3">
      <span className="flex-1">
        <span className="block text-body font-semibold">{label}</span>
        {hint && <span className="block text-callout text-fg-2">{hint}</span>}
      </span>
      <input
        type="checkbox"
        name={name}
        {...(checked === undefined ? { defaultChecked } : { checked, onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange?.(e.target.checked) })}
        className="peer sr-only"
      />
      <span
        className="relative h-[31px] w-[51px] shrink-0 rounded-full bg-fg-3/40 ring-1 ring-line transition-colors duration-300 after:absolute after:left-[2px] after:top-[2px] after:size-[27px] after:rounded-full after:bg-white after:shadow after:transition-transform after:duration-300 after:ease-[var(--ease-spring)] peer-checked:bg-success peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-accent"
        aria-hidden
      />
    </label>
  )
}
