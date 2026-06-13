import { BANKS, getBank } from '@/lib/importar/banks.config'

const UNAVAILABLE_IDS = ['banco-do-brasil', 'picpay', 'bradesco', 'santander', 'c6', 'caixa', 'inter']

describe('banks.config', () => {
  it('lists exactly 8 banks', () => {
    expect(BANKS).toHaveLength(8)
  })

  it('marks nubank as available', () => {
    expect(BANKS.find(b => b.id === 'nubank')?.available).toBe(true)
  })

  it('marks all banks without a parser as unavailable', () => {
    for (const id of UNAVAILABLE_IDS) {
      expect(BANKS.find(b => b.id === id)?.available).toBe(false)
    }
  })

  describe('getBank', () => {
    it('returns the matching bank config', () => {
      expect(getBank('nubank')?.name).toBe('Nubank')
    })

    it('returns undefined for an unknown id', () => {
      expect(getBank('inexistente')).toBeUndefined()
    })
  })
})
