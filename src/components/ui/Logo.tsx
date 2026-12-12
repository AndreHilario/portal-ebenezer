import Image from 'next/image'
import clsx from 'clsx'

/**
 * Logo do tenant em máscara de seixo, sobre fundo claro (o PNG do tenant tem fundo branco).
 * O arquivo deve vir recortado no símbolo (pouca margem), com pelo menos 512 px.
 */
export function PebbleLogo({ src, size, className, priority }: { src: string; size: number; className?: string; priority?: boolean }) {
  // o símbolo ocupa ~84% do seixo: folga para o recorte arredondado não cortar as pontas
  const inner = Math.round(size * 0.84)
  return (
    <span className={clsx('pebble grid shrink-0 place-items-center overflow-hidden bg-white shadow-[var(--shadow-sm)]', className)} style={{ width: size, height: size }}>
      {/* sem ampliar por CSS (isso pixelava): a imagem já vem recortada no símbolo e é pedida
          no tamanho exato em que aparece, em 1x/2x/3x conforme a tela */}
      <Image src={src} alt="" width={inner} height={inner} quality={90} priority={priority} />
    </span>
  )
}
