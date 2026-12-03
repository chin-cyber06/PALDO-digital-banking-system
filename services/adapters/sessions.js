// PROPOSED GET /sessions item -> frontend session. `status` is "active" or "revoked".
export const fromApiDeviceSession = (raw) => ({
  id: raw.session_id ?? raw.id,
  device: raw.device_name ?? raw.device ?? "Unknown device",
  ip: raw.ip_address ?? raw.ip ?? "",
  createdAt: raw.created_at,
  expiresAt: raw.expires_at,
  status: raw.revoked_at ? "revoked" : raw.status ?? "active",
  current: Boolean(raw.is_current ?? raw.current),
})
