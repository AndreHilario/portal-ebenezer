import { describe, expect, it } from 'vitest'
import { buildColumns, relativeDay, sundaysOfMonth, todayIn } from '@/server/domain/dates'
import { buildTheme, contrast } from '@/server/domain/theme'
import { compactRoles, coverage, duplicateShape, dutiesOf, findConflicts, whatsappText } from '@/server/domain/schedule'
import { buildSeed } from '@/mocks/seed'

describe('datas', () => {
  it('domingos de dezembro/2026 batem com a planilha', () => {
    expect(sundaysOfMonth('2026-12')).toEqual(['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27'])
  })
  it('colunas semanais vão de domingo a sábado (27/12 a 02/01)', () => {
    let n = 0
    const cols = buildColumns('2026-12', 'weeks', () => `c${n++}`)
    expect(cols.at(-1)).toMatchObject({ date: '2026-12-27', endDate: '2027-01-02' })
  })
  it('"hoje" respeita o fuso do tenant', () => {
    // 02:00 UTC de 06/12 ainda é 05/12 em São Paulo
    expect(todayIn('America/Sao_Paulo', new Date('2026-12-06T02:00:00Z'))).toBe('2026-12-05')
  })
  it('datas relativas', () => {
    expect(relativeDay('2026-12-06', '2026-12-05')).toBe('Amanhã')
    expect(relativeDay('2026-12-05', '2026-12-05')).toBe('Hoje')
  })
})

describe('tema "Pedra de Ajuda"', () => {
  const ipe = { primary: '#005B40', accent: '#C59544', alert: '#B85C3B', neutralHue: 80 }

  it('a cor da IPE vira o tom 700 e todas as combinações passam', () => {
    const t = buildTheme(ipe)
    expect(t.primary[700]).toBe('#005B40')
    expect(t.ok).toBe(true)
  })

  it('texto principal tem AAA (≥ 7:1) no claro e no escuro', () => {
    const t = buildTheme(ipe)
    for (const pair of ['Texto principal no fundo creme', 'Texto principal no modo escuro']) {
      expect(t.checks.find((c) => c.pair === pair)!.ratio).toBeGreaterThanOrEqual(7)
    }
  })

  it('versículo no header verde e header compacto (vidro) passam', () => {
    const t = buildTheme(ipe)
    expect(t.checks.find((c) => c.pair === 'Versículo no header')!.ratio).toBeGreaterThanOrEqual(7)
    expect(t.checks.find((c) => c.pair === 'Header compacto (vidro, pior caso)')!.ratio).toBeGreaterThanOrEqual(7)
  })

  it('fundo do modo escuro é verde-noite (não preto puro) e o creme é quente', () => {
    const t = buildTheme(ipe)
    expect(t.night.bg).not.toBe('#000000')
    expect(contrast(t.night.bg, '#000000')).toBeGreaterThan(1.1)
    const [r, , b] = [1, 3, 5].map((i) => parseInt(t.neutral[50].slice(i, i + 2), 16))
    expect(r).toBeGreaterThan(b) // creme puxa para o quente
  })

  it('cor clara do tenant fica no degrau claro e os botões usam um tom escuro acessível', () => {
    const t = buildTheme({ ...ipe, primary: '#A8E6CF' })
    expect(t.primary[200]).toBe('#A8E6CF')
    expect(contrast('#FFFFFF', t.primary[700])).toBeGreaterThanOrEqual(4.5)
  })

})

describe('seed e escalas', () => {
  const seed = buildSeed()
  const ministries = new Map(seed.ministries.map((m) => [m.id, m]))
  const louvor = seed.schedules.find((s) => s.id === 's-louvor-2026-12')!
  const diac = seed.schedules.find((s) => s.id === 's-diaconos-2026-12')!

  it('EBD tem as 4 salas com a quantidade de professores pedida', () => {
    const salas = seed.categories.filter((c) => c.ministryId === 'm-ebd').map((c) => [c.name, c.capacity, c.allowsGuests])
    expect(salas).toEqual([
      ['Pré-adolescentes', 3, false],
      ['Adolescentes', 4, true],
      ['Jovens', 3, true],
      ['Adultos', 5, false],
    ])
  })

  it('louvor segue as linhas da planilha', () => {
    expect(louvor.rows).toHaveLength(20)
    expect(louvor.rows.filter((r) => r.kind === 'text').map((r) => [r.label, r.qty])).toEqual([
      ['Cântico · EBD', 2], ['Hino · EBD', 1], ['Cântico · culto', 3], ['Hino · culto', 2],
    ])
  })

  it('escala do Miguel em dezembro (som 13/12, violão 06 e 20)', () => {
    const duties = dutiesOf('p-miguel', seed.schedules, ministries)
    expect(duties.map((d) => [d.date, d.roles.map((r) => r.label).sort()])).toEqual([
      ['2026-12-06', ['Violão · manhã', 'Violão · noite']],
      ['2026-12-13', ['Som']],
      ['2026-12-20', ['Violão · manhã', 'Violão · noite']],
    ])
  })

  it('Tiago aparece no louvor (bateria 13/12) e nos diáconos (aux. Ceia e plantão)', () => {
    const duties = dutiesOf('p-tiago', seed.schedules, ministries)
    expect(duties.map((d) => d.ministryName)).toEqual(['Diáconos', 'Louvor', 'Diáconos'])
  })

  it('rascunho (EBD) não aparece para o membro', () => {
    expect(seed.schedules.find((s) => s.ministryId === 'm-ebd')!.status).toBe('draft')
    expect(dutiesOf('p-pedro', seed.schedules, ministries).every((d) => d.ministryId !== 'm-ebd')).toBe(true)
  })

  it('detecta Pedro no vocal e na guitarra da manhã (aviso)', () => {
    const c = findConflicts(seed.schedules, ministries).filter((x) => x.personId === 'p-pedro')
    expect(c.map((x) => x.date)).toEqual(['2026-12-06', '2026-12-20'])
  })

  it('cobertura e texto de WhatsApp', () => {
    expect(coverage(diac)).toEqual({ filled: 9, total: 12 })
    const people = new Map(seed.people.map((p) => [p.id, p]))
    const txt = whatsappText(louvor, ministries.get('m-louvor')!, people)
    expect(txt).toContain('*LOUVOR · DEZEMBRO DE 2026*')
    expect(txt).toContain('Baixo · manhã: André')
    expect(txt).toContain('🎵 Hino · culto: 239 - Nasce Jesus · Em amor por mim')
  })

  it('termina com o versículo-lema quando a igreja pede, e só então', () => {
    const m = ministries.get('m-louvor')!
    const people = new Map(seed.people.map((p) => [p.id, p]))
    const motto = { enabled: true, showInExports: true, text: 'Até aqui nos ajudou o Senhor.', reference: '1 Samuel 7.12' }
    expect(whatsappText(louvor, m, people, undefined, motto).split('\n').at(-1)).toBe('_“Até aqui nos ajudou o Senhor.”_ (1 Samuel 7.12)')
    expect(whatsappText(louvor, m, people, undefined, { ...motto, showInExports: false })).not.toContain('Até aqui')
    expect(whatsappText(louvor, m, people, undefined, { ...motto, enabled: false })).not.toContain('Até aqui')
  })

  it('agrupa funções repetidas por período', () => {
    expect(compactRoles(['Violão · manhã', 'Violão · noite', 'Som'])).toEqual(['Violão · manhã e noite', 'Som'])
  })

  it('duplicar mês copia por posição do domingo', () => {
    let n = 0
    const next = duplicateShape(louvor, ministries.get('m-louvor')!, '2027-01', () => `n${n++}`)
    expect(next.columns.map((c) => c.date)).toEqual(['2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31'])
    expect(next.cells.filter((c) => c.columnId === next.columns[0].id && c.rowId === 'som')[0].personId).toBe('p-kelvyn')
    expect(next.cells.some((c) => c.columnId === next.columns[4].id)).toBe(false)
  })
})

describe('aparência', () => {
  it('claro é o padrão; valores inválidos caem no padrão', async () => {
    const { resolveThemeMode } = await import('@/lib/appearance')
    expect(resolveThemeMode(undefined)).toBe('light')
    expect(resolveThemeMode('roxo')).toBe('light')
    expect(resolveThemeMode('dark')).toBe('dark')
    expect(resolveThemeMode('system')).toBe('system')
  })
})

describe('personas de demonstração', () => {
  it('ganham login com demo1234, Pedro vira líder do Louvor, e não sobrescreve alterações', async () => {
    const { applyPersonas, DEMO_PASSWORD } = await import('@/mocks/personas')
    const { verifyPassword } = await import('@/server/auth/crypto')
    const data = buildSeed()
    expect(applyPersonas(data)).toBe(true)
    const miguel = data.people.find((p) => p.id === 'p-miguel')!
    expect(miguel.email).toBe('miguel@ipe.demo')
    expect(verifyPassword(DEMO_PASSWORD, miguel.passwordHash)).toBe(true)
    expect(data.roles.filter((r) => r.personId === 'p-pedro').map((r) => [r.role, r.ministryId])).toEqual([['ministry_leader', 'm-louvor']])
    expect(data.roles.some((r) => r.personId === 'p-miguel')).toBe(false)
    // segunda vez não muda nada (idempotente)
    expect(applyPersonas(data)).toBe(false)
  })
})
