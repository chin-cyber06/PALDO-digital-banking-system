import { useUiStore } from "~/stores/ui"

/** Copy text and tell the user whether it worked (clipboard can be blocked by the browser). */
export function useClipboard() {
  const ui = useUiStore()
  return async (text, message = "Copied") => {
    try {
      await navigator.clipboard.writeText(text)
      ui.notify(message)
    } catch {
      ui.notifyError("Couldn’t copy. Select and copy it manually.")
    }
  }
}
