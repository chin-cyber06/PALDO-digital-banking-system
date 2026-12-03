// True when mock services are active.
export function useDemoMode() {
  const { useMocks } = useRuntimeConfig().public
  return String(useMocks) !== "false"
}
