import type { ZodError } from 'zod'

/** Converte erros do Zod em { campo: mensagem } para os formulários. */
export function zodErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_'
    out[key] ??= issue.message
  }
  return out
}
