'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ChevronRight, KeyRound, Search } from 'lucide-react'
import { Avatar } from '@/components/ui/List'

type P = { id: string; name: string; email?: string; hasLogin: boolean; inactive: boolean; isAdmin: boolean; leads: string[]; ministryIds: string[] }
type M = { id: string; name: string; color: string }

export function PeopleList({ people, ministries }: { people: P[]; ministries: M[] }) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<string>('all')
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const list = people.filter(
    (p) =>
      (!q || norm(p.name).includes(norm(q)) || norm(p.email ?? '').includes(norm(q))) &&
      (filter === 'all' ||
        (filter === 'leaders' && (p.isAdmin || p.leads.length > 0)) ||
        (filter === 'nologin' && !p.hasLogin) ||
        p.ministryIds.includes(filter)),
  )

  return (
    <>
      <div className="relative mb-3">
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome ou e-mail" className="field !pl-10" aria-label="Buscar" />
      </div>
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {[
          ['all', 'Todos'],
          ['leaders', 'Liderança'],
          ['nologin', 'Sem acesso'],
          ...ministries.map((m) => [m.id, m.name]),
        ].map(([k, l]) => (
          <button key={k} type="button" className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {l}
          </button>
        ))}
      </div>
      <div className="inset-group">
        {list.map((p) => (
          <Link key={p.id} href={`/admin/pessoas/${p.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-surface-2">
            <Avatar name={p.name} size={36} />
            <span className="min-w-0 flex-1">
              <span className={`block truncate text-body ${p.inactive ? 'text-fg-3 line-through' : ''}`}>{p.name}</span>
              <span className="block truncate text-footnote text-fg-2">
                {[p.isAdmin && 'Admin', ...p.leads.map((l) => `Líder · ${l}`)].filter(Boolean).join(' · ') ||
                  ministries.filter((m) => p.ministryIds.includes(m.id)).map((m) => m.name).join(', ') ||
                  'Sem ministério'}
              </span>
            </span>
            {!p.hasLogin && <KeyRound size={16} className="text-fg-3" aria-label="Ainda sem acesso ao app" />}
            <ChevronRight size={18} className="text-fg-3" aria-hidden />
          </Link>
        ))}
        {list.length === 0 && <p className="px-4 py-4 text-subhead text-fg-2">Ninguém encontrado.</p>}
      </div>
      <p className="mx-4 mt-2 text-footnote text-fg-2">
        <KeyRound size={12} className="inline" aria-hidden /> = ainda não criou acesso ao app (envie o link de convite).
      </p>
    </>
  )
}
