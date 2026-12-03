import en from "~/i18n/en.js"
import fil from "~/i18n/fil.js"

export const DICTIONARIES = { en, fil }
export const LANGUAGES = [["en", "English"], ["fil", "Filipino"]]

/** Looks up `key` in the language, falls back to English, then to the key itself. {name} placeholders are filled from params. */
export function translate(language, key, params = {}) {
  const text = DICTIONARIES[language]?.[key] ?? DICTIONARIES.en[key] ?? key
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
}
