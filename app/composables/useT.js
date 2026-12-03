import { usePreferencesStore } from "~/stores/preferences"
import { translate } from "~/utils/i18n.js"

/** Returns t(key, params). Reads the language reactively, so templates update when it changes. */
export function useT() {
  const prefs = usePreferencesStore()
  return (key, params) => translate(prefs.language, key, params)
}
