import { request } from "./http.js"
import { fromApiBeneficiary, toApiBeneficiary } from "./adapters/beneficiaries.js"

// Handoff lists PUT (not PATCH) for updates; the old prototype route list had both. PUT is used.
export const beneficiariesService = {
  async list() {
    return (await request("/beneficiaries")).map(fromApiBeneficiary)
  },
  async create(input) {
    return fromApiBeneficiary(await request("/beneficiaries", { method: "POST", body: toApiBeneficiary(input) }))
  },
  async update(id, input) {
    return fromApiBeneficiary(await request(`/beneficiaries/${id}`, { method: "PUT", body: toApiBeneficiary(input) }))
  },
  async remove(id) {
    await request(`/beneficiaries/${id}`, { method: "DELETE" })
  },
}
