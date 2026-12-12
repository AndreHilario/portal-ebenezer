'use client'

import { useActionState, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { FormMessage, SubmitButton } from '@/components/ui/Form'
import type { ServiceTime, TenantSettings } from '@/server/domain/types'
import { saveSiteAction } from '../actions'

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

function F({ name, label, value, type = 'text', placeholder }: { name: string; label: string; value?: string; type?: string; placeholder?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={value} placeholder={placeholder} className="field" />
    </div>
  )
}

export function SiteForm({ tenant }: { tenant: { name: string; shortName: string; settings: TenantSettings } }) {
  const [state, action] = useActionState(saveSiteAction, null)
  const s = tenant.settings
  const [times, setTimes] = useState<ServiceTime[]>(s.serviceTimes)

  return (
    <form action={action} className="space-y-4">
      <section className="card space-y-3 p-4">
        <h2 className="text-headline font-semibold">Identificação</h2>
        <F name="name" label="Nome completo" value={tenant.name} />
        <F name="shortName" label="Nome curto (ícone do app)" value={tenant.shortName} />
        <div>
          <label className="label" htmlFor="about">Quem somos</label>
          <textarea id="about" name="about" rows={4} defaultValue={s.about} className="field" />
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-headline font-semibold">Horários dos cultos</h2>
        {times.map((t, i) => (
          <div key={i} className="grid grid-cols-[1fr_7.5rem_6rem_auto] items-end gap-2">
            <input name="st_label" defaultValue={t.label} className="field" aria-label="Nome" placeholder="Culto" />
            <select name="st_weekday" defaultValue={t.weekday} className="field" aria-label="Dia">
              {WEEKDAYS.map((w, d) => (
                <option key={d} value={d}>{w}</option>
              ))}
            </select>
            <input name="st_time" type="time" defaultValue={t.time} className="field" aria-label="Horário" />
            <button type="button" className="grid size-11 place-items-center rounded-full bg-danger/10 text-danger" aria-label="Remover horário" onClick={() => setTimes(times.filter((_, j) => j !== i))}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button type="button" className="btn btn-tinted btn-sm" onClick={() => setTimes([...times, { label: '', weekday: 0, time: '19:00' }])}>
          <Plus size={16} aria-hidden /> Horário
        </button>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <F name="morning" label="Escalas da manhã começam" value={s.periodTimes.morning} type="time" />
          <F name="night" label="Escalas da noite começam" value={s.periodTimes.night} type="time" />
        </div>
        <p className="text-footnote text-fg-2">Usado nos lembretes e no calendário do celular.</p>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-headline font-semibold">Localização e contato</h2>
        <F name="address" label="Endereço" value={s.address} />
        <F name="mapsQuery" label="Busca no mapa" value={s.mapsQuery} placeholder="Endereço ou nome no Google Maps" />
        <div className="grid grid-cols-2 gap-3">
          <F name="phone" label="Telefone" value={s.phone} type="tel" />
          <F name="whatsapp" label="WhatsApp" value={s.whatsapp} type="tel" />
        </div>
        <F name="email" label="E-mail" value={s.email} type="email" />
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-headline font-semibold">Fachada (para quem vem pela primeira vez)</h2>
        <p className="text-subhead text-fg-2">A foto aparece no início do site e em “Como chegar”, e também quando alguém compartilha o link do site no WhatsApp.</p>
        <F name="facadeUrl" label="Foto da fachada (caminho ou link)" value={s.arrival?.photoUrl} placeholder="/tenants/minha-igreja/fachada.jpg" />
        <div>
          <label className="label" htmlFor="facadeAlt">Descrição da foto (para quem usa leitor de tela)</label>
          <textarea id="facadeAlt" name="facadeAlt" rows={2} maxLength={400} defaultValue={s.arrival?.photoAlt} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="landmarks">Como reconhecer a igreja na rua (um por linha)</label>
          <textarea id="landmarks" name="landmarks" rows={4} defaultValue={s.arrival?.landmarks.join('\n')} className="field" placeholder={'Prédio verde com o nome na fachada\nPróximo ao supermercado X'} />
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-headline font-semibold">Redes e mídias (links completos)</h2>
        <F name="instagram" label="Instagram" value={s.socials.instagram} placeholder="https://instagram.com/..." />
        <F name="youtube" label="YouTube" value={s.socials.youtube} placeholder="https://youtube.com/@..." />
        <F name="spotify" label="Spotify (podcast)" value={s.socials.spotify} placeholder="https://open.spotify.com/show/..." />
        <F name="facebook" label="Facebook" value={s.socials.facebook} placeholder="https://facebook.com/..." />
      </section>

      <FormMessage state={state} />
      <SubmitButton className="w-full">Salvar site</SubmitButton>
    </form>
  )
}
