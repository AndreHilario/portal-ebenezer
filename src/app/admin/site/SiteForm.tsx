'use client'

import { useActionState, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { FormMessage, SubmitButton } from '@/components/ui/Form'
import type { ServiceRepeat, ServiceTime, TenantSettings } from '@/server/domain/types'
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

const NTH = [
  { v: 1, l: '1ª / 1º' },
  { v: 2, l: '2ª / 2º' },
  { v: 3, l: '3ª / 3º' },
  { v: 4, l: '4ª / 4º' },
  { v: 5, l: '5ª / 5º' },
  { v: -1, l: 'Última / último' },
]

/** Um compromisso: nome, dia, horário, como repete, observação e tema. */
function ServiceRow({ t, n, onRemove }: { t: ServiceTime & { key: string }; n: number; onRemove: () => void }) {
  const [repeat, setRepeat] = useState<ServiceRepeat>(t.repeat ?? 'weekly')
  const id = (f: string) => `${t.key}-${f}`
  return (
    <fieldset className="space-y-3 rounded-[var(--radius-md)] border border-line p-3">
      <legend className="px-1 text-subhead font-bold text-fg-2">Compromisso {n}</legend>
      <div>
        <label className="label" htmlFor={id('label')}>Nome</label>
        <input id={id('label')} name="st_label" defaultValue={t.label} className="field" placeholder="Culto, Estudo bíblico…" />
      </div>
      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
        <div>
          <label className="label" htmlFor={id('weekday')}>Dia</label>
          <select id={id('weekday')} name="st_weekday" defaultValue={t.weekday} className="field">
            {WEEKDAYS.map((w, d) => (
              <option key={d} value={d}>{w}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={id('time')}>Horário</label>
          <input id={id('time')} name="st_time" type="time" defaultValue={t.time} className="field" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
        <div>
          <label className="label" htmlFor={id('repeat')}>Repete</label>
          <select id={id('repeat')} name="st_repeat" value={repeat} onChange={(e) => setRepeat(e.target.value as ServiceRepeat)} className="field">
            <option value="weekly">Toda semana</option>
            <option value="monthly">Uma vez por mês</option>
            <option value="monthly-five">Só em meses com 5 desse dia</option>
          </select>
        </div>
        {repeat === 'weekly' ? (
          <input type="hidden" name="st_nth" value="1" />
        ) : (
          <div>
            <label className="label" htmlFor={id('nth')}>Qual no mês</label>
            <select id={id('nth')} name="st_nth" defaultValue={t.nth ?? 1} className="field">
              {NTH.map((o) => (
                <option key={o.v} value={o.v}>{o.l}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div>
        <label className="label" htmlFor={id('note')}>Observação (opcional)</label>
        <input id={id('note')} name="st_note" defaultValue={t.note} maxLength={120} className="field" placeholder="Na igreja · EBD logo após o culto" />
      </div>
      <div>
        <label className="label" htmlFor={id('topic')}>Tema atual (opcional)</label>
        <input id={id('topic')} name="st_topic" defaultValue={t.topic} maxLength={120} className="field" placeholder="Ex.: Carta aos Romanos" />
        <p className="mt-1 text-footnote text-fg-2">Aparece no site como “Tema: …”. Deixe em branco quando não houver.</p>
      </div>
      <button type="button" className="btn btn-plain btn-sm text-danger" onClick={onRemove}>
        <Trash2 size={16} aria-hidden /> Remover este compromisso
      </button>
    </fieldset>
  )
}

export function SiteForm({ tenant }: { tenant: { name: string; shortName: string; settings: TenantSettings } }) {
  const [state, action] = useActionState(saveSiteAction, null)
  const s = tenant.settings
  const [times, setTimes] = useState<(ServiceTime & { key: string })[]>(() => s.serviceTimes.map((t, i) => ({ ...t, key: `st-${i}` })))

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
        <h2 className="text-headline font-semibold">Cultos e compromissos fixos</h2>
        <p className="text-subhead text-fg-2">
          Aparecem em “Nossos horários” e no “Próximo encontro” da página inicial. Um compromisso mensal no mesmo dia e horário de um semanal fica no lugar dele naquele dia (ex.: ceia às 9h no lugar da EBD).
        </p>
        {times.map((t, i) => (
          <ServiceRow key={t.key} t={t} n={i + 1} onRemove={() => setTimes(times.filter((x) => x.key !== t.key))} />
        ))}
        <button type="button" className="btn btn-tinted btn-sm" onClick={() => setTimes([...times, { key: crypto.randomUUID(), label: '', weekday: 0, time: '19:00' }])}>
          <Plus size={16} aria-hidden /> Adicionar compromisso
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
