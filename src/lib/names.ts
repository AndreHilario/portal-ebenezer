/** Tira títulos ("Pr.", "Pb.", "Rev.", "Dc.") para iniciais e primeiro nome. */
const TITLE = /^(Pr|Pb|Rev|Dc|Dra?|Ir)\.?\s+/i

export function initials(name: string): string {
  return name
    .replace(TITLE, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase()
}

export function firstName(name: string): string {
  return name.replace(TITLE, '').split(/\s+/)[0] ?? name
}
