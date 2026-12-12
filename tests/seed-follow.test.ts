import { describe, expect, it } from 'vitest'
import { buildSeed } from '@/mocks/seed'
import { followSeed } from '@/server/adapters/mock/store'

const ipe = (d: ReturnType<typeof buildSeed>) => d.tenants.find((t) => t.id === 'tenant-ipe')!

describe('campos do seed no modo mock', () => {
  it('acompanham a mudança no código quando ninguém os editou no admin', () => {
    const data = buildSeed()
    followSeed(data)
    const newer = buildSeed()
    ipe(newer).settings.about = 'Texto novo do código'
    followSeed(data, newer)
    expect(ipe(data).settings.about).toBe('Texto novo do código')
  })

  it('edição feita no admin sempre vence o seed', () => {
    const data = buildSeed()
    followSeed(data)
    ipe(data).settings.address = 'Rua editada no admin, 10'
    const newer = buildSeed()
    ipe(newer).settings.address = 'Outro endereço no código'
    followSeed(data, newer)
    expect(ipe(data).settings.address).toBe('Rua editada no admin, 10')
  })

  it('na primeira vez, troca valores de seeds antigos (ARA) e preserva o que foi editado', () => {
    const data = buildSeed()
    ipe(data).motto = { ...ipe(data).motto, text: 'Até aqui nos ajudou o Senhor.', bibleVersion: 'ARA' }
    ipe(data).settings.address = 'Avenida editada no admin'
    delete data.seedApplied
    followSeed(data)
    expect(ipe(data).motto.bibleVersion).toBe('NAA')
    expect(ipe(data).settings.address).toBe('Avenida editada no admin')
  })
})
