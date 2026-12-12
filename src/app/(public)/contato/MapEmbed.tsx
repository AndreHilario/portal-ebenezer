'use client'

import { useEffect, useState } from 'react'
import { Expand, Map as MapIcon, MapPin, Navigation } from 'lucide-react'
import { Sheet } from '@/components/ui/Sheet'

type Props = {
  /** Busca já codificada (endereço ou nome do lugar). */
  query: string
  /** Nome curto mostrado no alfinete ("IPE Taubaté"). */
  place: string
  routeHref: string
  wazeHref: string
}

const embedSrc = (q: string, z: number) => `https://www.google.com/maps?q=${q}&z=${z}&output=embed`

/**
 * Prévia do mapa já carregada, mas "parada": não rouba a rolagem da página no celular
 * (o clássico dedo preso no mapa). Tocar em qualquer parte abre o mapa grande, que aí sim
 * pode ser arrastado, com os botões de rota embaixo.
 * Quem ativou "economia de dados" no aparelho vê um cartão leve e carrega só se pedir.
 */
export function MapEmbed({ query, place, routeHref, wazeHref }: Props) {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [saveData, setSaveData] = useState(false)
  const [wantMap, setWantMap] = useState(false)

  useEffect(() => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (c?.saveData) setSaveData(true)
  }, [])

  const showPreview = !saveData || wantMap

  return (
    <>
      <div className="relative h-56 overflow-hidden bg-surface-2 min-[400px]:h-64">
        {/* fundo enquanto carrega (ou no modo economia): alfinete sobre "quarteirões" */}
        <div className={`map-placeholder absolute inset-0 grid place-items-center transition-opacity duration-300 ${loaded ? 'opacity-0' : 'opacity-100'}`} aria-hidden>
          <MapPin size={40} className="text-accent" />
        </div>

        {showPreview && (
          <iframe
            title="Prévia do mapa"
            src={embedSrc(query, 16)}
            onLoad={() => setLoaded(true)}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            tabIndex={-1}
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full border-0"
          />
        )}

        {/* a prévia inteira é um botão: abre o mapa grande */}
        <button
          type="button"
          onClick={() => (showPreview ? setOpen(true) : setWantMap(true))}
          className="absolute inset-0 flex flex-col justify-between p-3 pb-7 text-left"
        >
          <span className="inline-flex min-h-10 max-w-[85%] items-center gap-1.5 self-start rounded-full bg-surface px-3.5 text-callout font-bold text-fg shadow-[var(--shadow-md)]">
            <MapPin size={18} className="shrink-0 text-accent" aria-hidden /> {place}
          </span>
          <span className="inline-flex min-h-12 items-center gap-2 self-end rounded-full bg-[var(--brand)] px-4 text-callout font-bold text-[var(--on-brand)] shadow-[var(--shadow-md)]">
            {showPreview ? (
              <>
                <Expand size={18} aria-hidden /> Ampliar mapa
              </>
            ) : (
              <>
                <MapIcon size={18} aria-hidden /> Mostrar o mapa
              </>
            )}
          </span>
        </button>
      </div>

      <Sheet open={open} onOpenChange={setOpen} title="Mapa" description="Arraste e use dois dedos para aproximar." full>
        <div className="flex flex-col gap-3">
          <div className="map-placeholder h-[min(62dvh,640px)] overflow-hidden rounded-[var(--radius-lg)]">
            {open && <iframe title="Mapa da igreja" src={embedSrc(query, 17)} className="h-full w-full border-0" referrerPolicy="no-referrer-when-downgrade" />}
          </div>
          <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
            <a className="btn btn-filled" href={routeHref} target="_blank" rel="noopener noreferrer">
              <Navigation size={20} aria-hidden /> Traçar rota
            </a>
            <a className="btn btn-tinted" href={wazeHref} target="_blank" rel="noopener noreferrer">
              <Navigation size={20} aria-hidden /> Ir pelo Waze
            </a>
          </div>
        </div>
      </Sheet>
    </>
  )
}
