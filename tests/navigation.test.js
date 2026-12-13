import { describe, it, expect } from 'vitest'
import {
  safeRedirect,
  isCustomerOnlyRoute,
  isMoneyRoute,
  isActivePath,
} from '~/utils/navigation.js'

describe('safeRedirect', () => {
  it('keeps a page inside the app', () => {
    expect(safeRedirect('/accounts')).toBe('/accounts')
  })
  it('blocks a link to another website', () => {
    expect(safeRedirect('https://example.com')).toBe('/')
  })
  it('blocks a link that starts with two slashes', () => {
    expect(safeRedirect('//evil.com')).toBe('/')
  })
  it('uses the home page when there is no value', () => {
    expect(safeRedirect(undefined)).toBe('/')
  })
  it('uses the home page for text without a starting slash', () => {
    expect(safeRedirect('accounts')).toBe('/')
  })
  it('uses the home page when the value is not text', () => {
    expect(safeRedirect(42)).toBe('/')
  })
})

describe('isCustomerOnlyRoute', () => {
  it('treats the home page as a customer page', () => {
    expect(isCustomerOnlyRoute('/')).toBe(true)
  })
  it('treats /accounts as a customer page', () => {
    expect(isCustomerOnlyRoute('/accounts')).toBe(true)
  })
  it('treats a page inside /accounts as a customer page', () => {
    expect(isCustomerOnlyRoute('/accounts/123')).toBe(true)
  })
  it('does not treat /admin as a customer page', () => {
    expect(isCustomerOnlyRoute('/admin')).toBe(false)
  })
  it('does not treat /admin/billers as a customer page', () => {
    expect(isCustomerOnlyRoute('/admin/billers')).toBe(false)
  })
  it('does not treat /login as a customer page', () => {
    expect(isCustomerOnlyRoute('/login')).toBe(false)
  })
  it('does not match a similar name', () => {
    expect(isCustomerOnlyRoute('/accountsx')).toBe(false)
  })
})

describe('isMoneyRoute', () => {
  it('knows /transfer moves money', () => {
    expect(isMoneyRoute('/transfer')).toBe(true)
  })
  it('knows a page inside /bills moves money', () => {
    expect(isMoneyRoute('/bills/electricity')).toBe(true)
  })
  it('knows /accounts does not move money', () => {
    expect(isMoneyRoute('/accounts')).toBe(false)
  })
})

describe('isActivePath', () => {
  it('marks the exact page as active', () => {
    expect(isActivePath('/transfer', '/transfer')).toBe(true)
  })
  it('marks a page inside the menu item as active', () => {
    expect(isActivePath('/transfer/review', '/transfer')).toBe(true)
  })
  it('keeps the Home item active only on the home page', () => {
    expect(isActivePath('/accounts', '/')).toBe(false)
  })
})