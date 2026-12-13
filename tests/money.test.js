import { describe, it, expect } from 'vitest'
import {
  formatMoney,
  toCentavos,
  fromCentavos,
  sanitizeAmountInput,
  centavosToInput,
} from '~/utils/money'

describe('money formatting', () => {
  it('shows commas and two decimals', () => {
    // CHECK against Step 1: change 510000 or the text if your output differs.
    expect(formatMoney(510000)).toContain('5,100.00')
  })

  it('shows zero correctly', () => {
    expect(formatMoney(0)).toContain('0.00')
  })

  it('converts pesos to centavos and back', () => {
    // CHECK against Step 1.
    expect(fromCentavos(toCentavos(5100))).toBe(5100)
  })
})

describe('amount input cleaning', () => {
  it('removes letters and symbols', () => {
    expect(sanitizeAmountInput('\u20b11,200')).toBe('1200')
  })

  it('keeps only two decimals', () => {
    expect(sanitizeAmountInput('12.345')).toBe('12.34')
  })

  it('keeps only one decimal point', () => {
    expect(sanitizeAmountInput('1.2.3')).toBe('1.23')
  })

  it('returns an empty text for an empty value', () => {
    expect(sanitizeAmountInput(null)).toBe('')
  })

  it('turns centavos into an input value', () => {
    // These two examples come from the comment in your own file.
    expect(centavosToInput(120050)).toBe('1200.5')
    expect(centavosToInput(4000000)).toBe('40000')
  })
})