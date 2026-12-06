/**
 * Gera a paleta do tenant (escalas 50–950 em OKLCH) a partir da cor primária,
 * e verifica contraste WCAG. Nenhuma cor de marca fica no código: entra a cor
 * do tenant, sai a escala.
 */

type RGB = [number, number, number]

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const fromLin = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

export function isHex(s: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(s)
}

export function hexToRgb(h: string): RGB {
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB
}

export function rgbToHex(rgb: RGB): string {
  return (
    '#' +
    rgb
      .map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}

export function hexToOklch(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map(toLin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI]
}

function oklchToLinear(L: number, C: number, H: number): RGB {
  const a = C * Math.cos((H * Math.PI) / 180)
  const b = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

export function oklchToHex(L: number, C: number, H: number): string {
  let c = C
  for (let i = 0; i < 60; i++) {
    const lin = oklchToLinear(L, c, H)
    if (lin.every((v) => v >= -1e-4 && v <= 1 + 1e-4)) return rgbToHex(lin.map((v) => fromLin(Math.max(0, v))) as RGB)
    c *= 0.95
  }
  return rgbToHex(oklchToLinear(L, 0, H).map((v) => fromLin(Math.max(0, v))) as RGB)
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(toLin)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
export type Step = (typeof STEPS)[number]
export type Scale = Record<Step, string>

const L_TARGETS: Record<Step, number> = {
  50: 0.975, 100: 0.945, 200: 0.89, 300: 0.81, 400: 0.7, 500: 0.58,
  600: 0.49, 700: 0.42, 800: 0.35, 900: 0.29, 950: 0.21,
}

/** Croma relativo por luminosidade: mais saturado no meio, mais suave nos extremos. */
const chromaShape = (L: number) => 0.3 + 0.8 * Math.max(0, 1 - Math.abs(L - 0.55) * 1.3)

/**
 * Escala 50–950 com o mesmo matiz da cor-base. A cor exata do tenant ocupa o degrau
 * de luminosidade mais próximo (ex.: #005B40 vira o 700).
 */
export function buildScale(base: string): Scale {
  const [L0, C0, H] = hexToOklch(base)
  const peak = C0 / chromaShape(L0)
  const out = {} as Scale
  let closest: Step = 500
  for (const step of STEPS) {
    const L = L_TARGETS[step]
    out[step] = oklchToHex(L, Math.max(0.006, peak * chromaShape(L)), H)
    if (Math.abs(L - L0) < Math.abs(L_TARGETS[closest] - L0)) closest = step
  }
  out[closest] = base.toUpperCase()
  return out
}

/** Neutros quentes (areia): pouco croma, matiz configurável; 50/100 viram creme/pergaminho. */
export function buildNeutral(hue: number): Scale {
  const out = {} as Scale
  for (const step of STEPS) out[step] = oklchToHex(L_TARGETS[step], 0.022 * chromaShape(L_TARGETS[step]) / chromaShape(0.55), hue)
  out[50] = oklchToHex(0.977, 0.014, hue + 5)
  out[100] = oklchToHex(0.95, 0.02, hue + 2)
  return out
}

/** "Verde-noite": fundos do modo escuro no matiz da marca (escuro profundo, não preto). */
export function buildNight(primaryHex: string) {
  const [, , H] = hexToOklch(primaryHex)
  return {
    bg: oklchToHex(0.215, 0.032, H),
    surface: oklchToHex(0.262, 0.034, H),
    surface2: oklchToHex(0.31, 0.034, H),
    border: oklchToHex(0.36, 0.03, H),
  }
}

/** Mistura `a` sobre `b` com opacidade `t` (para checar contraste em vidro). */
export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a)
  const y = hexToRgb(b)
  return rgbToHex(x.map((v, i) => v * t + y[i] * (1 - t)) as RGB)
}

export type ThemeCheck = { pair: string; ratio: number; min: number; ok: boolean; aaa: boolean }

export type ThemeInput = { primary: string; accent: string; alert: string; neutralHue: number }

export type BuiltTheme = {
  primary: Scale
  accent: Scale
  alert: Scale
  neutral: Scale
  night: ReturnType<typeof buildNight>
  /** CSS com as variáveis do tenant, para injetar no <html>. */
  css: string
  checks: ThemeCheck[]
  /** Todos os pares obrigatórios passam no mínimo (AA). */
  ok: boolean
}

/**
 * Paleta "Pedra de Ajuda": marca, destaque (ocre), alerta (terracota), neutros quentes
 * e verde-noite, com a verificação de contraste dos papéis usados na interface.
 */
export function buildTheme(input: ThemeInput): BuiltTheme {
  const primary = buildScale(input.primary)
  const accent = buildScale(input.accent)
  const alert = buildScale(input.alert)
  const neutral = buildNeutral(input.neutralHue)
  const night = buildNight(input.primary)

  const vars: string[] = []
  for (const s of STEPS) vars.push(`--p-${s}:${primary[s]}`, `--a-${s}:${accent[s]}`, `--t-${s}:${alert[s]}`, `--n-${s}:${neutral[s]}`)
  vars.push(`--night-bg:${night.bg}`, `--night-surface:${night.surface}`, `--night-surface-2:${night.surface2}`, `--night-border:${night.border}`)

  // [descrição, texto, fundo, mínimo]: 7 = AAA (texto principal), 4.5 = AA
  const pairs: [string, string, string, number][] = [
    ['Texto principal no fundo creme', neutral[950], neutral[50], 7],
    ['Texto principal no modo escuro', neutral[50], night.bg, 7],
    ['Texto secundário (claro)', neutral[700], neutral[50], 4.5],
    ['Texto secundário (escuro)', neutral[300], night.surface, 4.5],
    ['Botão principal (claro)', '#FFFFFF', primary[700], 4.5],
    ['Botão principal (escuro)', primary[950], primary[300], 4.5],
    ['Links e títulos (claro)', primary[700], neutral[50], 4.5],
    ['Links (escuro)', primary[300], night.bg, 4.5],
    ['Versículo no header', accent[50], primary[700], 4.5],
    ['Referência do versículo', accent[200], primary[700], 4.5],
    ['Header compacto (vidro, pior caso)', neutral[50], mix(primary[800], neutral[50], 0.9), 4.5],
    ['Texto dourado (celebração)', accent[800], neutral[50], 4.5],
    ['Alerta (claro)', alert[700], neutral[50], 4.5],
    ['Alerta (escuro)', alert[300], night.surface, 4.5],
  ]
  const checks = pairs.map(([pair, a, b, min]) => {
    const ratio = Math.round(contrast(a, b) * 100) / 100
    return { pair, ratio, min, ok: ratio >= min, aaa: ratio >= 7 }
  })

  return { primary, accent, alert, neutral, night, css: `:root{${vars.join(';')}}`, checks, ok: checks.every((c) => c.ok) }
}
