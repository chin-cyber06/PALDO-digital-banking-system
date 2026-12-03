// The mock services keep their data in localStorage, which plain Node doesn't have.
// This installs a tiny in-memory stand-in and returns the backing object for inspection.
export function installStorage() {
  const store = {}
  const base = {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => { store[key] = String(value) },
    removeItem: (key) => { delete store[key] },
  }
  // Object.keys(localStorage) must list stored keys (resetDemoData relies on it)
  globalThis.localStorage = new Proxy(base, {
    ownKeys: () => Object.keys(store),
    getOwnPropertyDescriptor: (_, key) => (key in store ? { enumerable: true, configurable: true, value: store[key] } : undefined),
  })
  return store
}
