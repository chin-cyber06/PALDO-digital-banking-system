import { describe, it, expect } from 'vitest'
import { STRONG_PASSWORD } from '~/schemas/auth'
import { accountNumberSchema, noteSchema, amountSchema, emailSchema } from '~/schemas/common'
import { otpSchema } from '~/schemas/movements'

const ok = (schema, value) => schema.safeParse(value).success

describe('password rule', () => {
  it('accepts upper case, lower case, number, symbol, and 8+ characters', () => {
    expect(STRONG_PASSWORD.test('Sofia@12345')).toBe(true)
  })
  it('rejects a password with no symbol', () => {
    expect(STRONG_PASSWORD.test('Sofia12345')).toBe(false)
  })
  it('rejects a password with no capital letter', () => {
    expect(STRONG_PASSWORD.test('sofia@12345')).toBe(false)
  })
  it('rejects a password with no small letter', () => {
    expect(STRONG_PASSWORD.test('SOFIA@12345')).toBe(false)
  })
  it('rejects a password with no number', () => {
    expect(STRONG_PASSWORD.test('Sofia@abcde')).toBe(false)
  })
  it('rejects a password shorter than 8 characters', () => {
    expect(STRONG_PASSWORD.test('So@1')).toBe(false)
  })
})

describe('one-time code (OTP)', () => {
  it('accepts 6 digits', () => {
    expect(ok(otpSchema, '123456')).toBe(true)
  })
  it('rejects 5 digits', () => {
    expect(ok(otpSchema, '12345')).toBe(false)
  })
  it('rejects letters', () => {
    expect(ok(otpSchema, '12345a')).toBe(false)
  })
  it('shows a clear message', () => {
    const result = otpSchema.safeParse('12')
    expect(result.error.issues[0].message).toBe('Enter the 6-digit code.')
  })
})

// CHECK these against the Step A output. Change a test only if the Step A output
// shows the app is right and the test guess was wrong.
describe('account number', () => {
  it('accepts exactly 16 digits', () => {
    expect(ok(accountNumberSchema, '1234567890123456')).toBe(true)
  })
  it('rejects 15 digits', () => {
    expect(ok(accountNumberSchema, '123456789012345')).toBe(false)
  })
  it('rejects letters', () => {
    expect(ok(accountNumberSchema, '12345678901234ab')).toBe(false)
  })
})

describe('transfer note', () => {
  it('accepts 100 characters', () => {
    expect(ok(noteSchema, 'a'.repeat(100))).toBe(true)
  })
  it('rejects 101 characters', () => {
    expect(ok(noteSchema, 'a'.repeat(101))).toBe(false)
  })
})

describe('amount', () => {
  it('accepts a normal amount', () => {
    expect(ok(amountSchema, '1200.50')).toBe(true)
  })
  it('rejects zero', () => {
    expect(ok(amountSchema, '0')).toBe(false)
  })
  it('rejects an empty amount', () => {
    expect(ok(amountSchema, '')).toBe(false)
  })
})

describe('email', () => {
  it('accepts a normal email', () => {
    expect(ok(emailSchema, 'a@b.com')).toBe(true)
  })
  it('rejects text that is not an email', () => {
    expect(ok(emailSchema, 'not-an-email')).toBe(false)
  })
})