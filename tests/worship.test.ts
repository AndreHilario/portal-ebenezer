import { describe, expect, it } from 'vitest'
import { nextOccurrence, nextServiceDay, occursOn, repeatLabel, servicesOn } from '@/server/domain/worship'
import type { ServiceTime } from '@/server/domain/types'

const EBD: ServiceTime = { label: 'Escola Bíblica Dominical', weekday: 0, time: '09:00' }
const CULTO: ServiceTime = { label: 'Culto', weekday: 0, time: '18:30' }
const CEIA: ServiceTime = { label: 'Culto de Ceia', weekday: 0, time: '09:00', repeat: 'monthly-five', nth: 3, note: 'EBD logo após o culto' }
const ESTUDO: ServiceTime = { label: 'Estudo bíblico com o Pastor', weekday: 4, time: '19:45' }
const ORACAO: ServiceTime = { label: 'Reunião de oração', weekday: 2, time: '20:00', repeat: 'monthly', nth: 1 }
const ALL = [EBD, CULTO, CEIA, ESTUDO, ORACAO]

describe('compromissos fixos da igreja', () => {
  it('semanal acontece todo dia da semana certo', () => {
    expect(occursOn(ESTUDO, '2026-12-10')).toBe(true) // quinta
    expect(occursOn(ESTUDO, '2026-12-11')).toBe(false) // sexta
  })

  it('1ª terça do mês', () => {
    expect(occursOn(ORACAO, '2026-12-01')).toBe(true)
    expect(occursOn(ORACAO, '2026-12-08')).toBe(false)
    expect(occursOn(ORACAO, '2027-01-05')).toBe(true)
  })

  it('última do mês (nth -1)', () => {
    const ultima = { ...ORACAO, nth: -1 }
    expect(occursOn(ultima, '2026-12-29')).toBe(true) // dez/2026 tem 5 terças
    expect(occursOn(ultima, '2026-11-24')).toBe(true) // nov/2026 tem 4
    expect(occursOn(ultima, '2026-12-22')).toBe(false)
  })

  it('ceia: 3º domingo só nos meses com 5 domingos', () => {
    expect(occursOn(CEIA, '2026-11-15')).toBe(true) // nov/2026: 5 domingos
    expect(occursOn(CEIA, '2026-12-20')).toBe(false) // dez/2026: 4 domingos
    expect(occursOn(CEIA, '2027-01-17')).toBe(true) // jan/2027: 5 domingos
    expect(occursOn(CEIA, '2027-01-10')).toBe(false)
  })

  it('no domingo da ceia, a ceia das 9h fica no lugar da EBD das 9h; o culto da noite continua', () => {
    expect(servicesOn(ALL, '2027-01-17').map((s) => s.label)).toEqual(['Culto de Ceia', 'Culto'])
    expect(servicesOn(ALL, '2027-01-10').map((s) => s.label)).toEqual(['Escola Bíblica Dominical', 'Culto'])
  })

  it('próximo dia com culto respeita o horário de hoje', () => {
    // quinta 10/12 às 20h: o estudo (19h45) já começou → próximo é domingo 13
    expect(nextServiceDay(ALL, '2026-12-10', '20:00')?.day).toBe('2026-12-13')
    expect(nextServiceDay(ALL, '2026-12-10', '19:00')?.list.map((s) => s.label)).toEqual(['Estudo bíblico com o Pastor'])
  })

  it('próxima ocorrência e rótulos por extenso', () => {
    expect(nextOccurrence(CEIA, '2026-12-12')).toBe('2027-01-17')
    expect(nextOccurrence(ORACAO, '2026-12-12')).toBe('2027-01-05')
    expect(repeatLabel(ESTUDO)).toBe('Toda quinta-feira')
    expect(repeatLabel(EBD)).toBe('Todo domingo')
    expect(repeatLabel(ORACAO)).toBe('1ª terça-feira do mês')
    expect(repeatLabel(CEIA)).toBe('3º domingo dos meses com 5 domingos')
    expect(repeatLabel({ ...ORACAO, nth: -1 })).toBe('última terça-feira do mês')
  })
})
