import Image from 'next/image'
import clsx from 'clsx'

/** Logo do tenant em máscara de seixo, sobre fundo claro (o PNG do tenant tem fundo branco). */
export function PebbleLogo({ src, size, className, priority }: { src: string; size: number; className?: string; priority?: boolean }) {
  return (
    <span className={clsx('pebble grid shrink-0 place-items-center overflow-hidden bg-white shadow-[var(--shadow-sm)]', className)} style={{ width: size, height: size }}>
      <Image src={src} alt="" width={size} height={size} className="scale-[1.6]" priority={priority} />
    </span>
  )
}
