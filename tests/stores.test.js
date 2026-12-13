import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePreferencesStore } from '~/stores/preferences'
import { STORAGE_KEYS } from '~~/config/app.js'

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})

describe('preferences store', () => {
  it('starts with the balance visible', () => {
    const store = usePreferencesStore()
    expect(store.balanceHidden).toBe(false)
  })

  it('hides the balance after toggling', () => {
    const store = usePreferencesStore()
    store.toggleBalanceHidden()
    expect(store.balanceHidden).toBe(true)
  })

  it('shows the balance again after toggling twice', () => {
    const store = usePreferencesStore()
    store.toggleBalanceHidden()
    store.toggleBalanceHidden()
    expect(store.balanceHidden).toBe(false)
  })

  it('saves the balance setting in the browser', () => {
    const store = usePreferencesStore()
    store.setBalanceHidden(true)
    expect(localStorage.getItem(STORAGE_KEYS.balanceHidden)).toBe('true')
  })

  it('restores saved choices when the app starts', () => {
    localStorage.setItem(STORAGE_KEYS.theme, 'dark')
    localStorage.setItem(STORAGE_KEYS.language, 'fil')
    localStorage.setItem(STORAGE_KEYS.balanceHidden, 'true')
    const store = usePreferencesStore()
    store.hydrate()
    expect(store.themeMode).toBe('dark')
    expect(store.language).toBe('fil')
    expect(store.balanceHidden).toBe(true)
    expect(store.hydrated).toBe(true)
  })

  it('uses safe defaults for unknown saved values', () => {
    localStorage.setItem(STORAGE_KEYS.theme, 'purple')
    localStorage.setItem(STORAGE_KEYS.language, 'xx')
    const store = usePreferencesStore()
    store.hydrate()
    expect(store.themeMode).toBe('light')
    expect(store.language).toBe('en')
  })

  it('switches to the dark theme', () => {
    const store = usePreferencesStore()
    store.setTheme('dark')
    expect(store.themeMode).toBe('dark')
    expect(store.isDark).toBe(true)
  })

  it('treats an unknown theme as light', () => {
    const store = usePreferencesStore()
    store.setTheme('purple')
    expect(store.themeMode).toBe('light')
  })

  it('toggles the theme back and forth', () => {
    const store = usePreferencesStore()
    store.toggleTheme()
    expect(store.themeMode).toBe('dark')
    store.toggleTheme()
    expect(store.themeMode).toBe('light')
  })

  it('accepts only English or Filipino', () => {
    const store = usePreferencesStore()
    store.setLanguage('fil')
    expect(store.language).toBe('fil')
    store.setLanguage('xx')
    expect(store.language).toBe('en')
  })

  it('puts the dark class and the language on the page', () => {
    const store = usePreferencesStore()
    store.setTheme('dark')
    store.setLanguage('fil')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.lang).toBe('fil')
  })
})