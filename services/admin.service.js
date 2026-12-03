import { request } from "./http.js"
import { fromApiBiller, fromApiCategory } from "./adapters/bills.js"
import { toApiBiller, toApiCategory } from "./adapters/admin.js"

// PROPOSED. The handoff lists PATCH /admin/billers and PATCH /admin/bill-categories WITHOUT an :id
// (an inconsistency). Here: PATCH /admin/billers/:id for biller edits and PUT /admin/bill-categories/:id.
export const adminService = {
  async listBillers() { return (await request("/admin/billers")).map(fromApiBiller) },
  async createBiller(input) { return fromApiBiller(await request("/admin/billers", { method: "POST", body: toApiBiller(input) })) },
  async updateBiller(id, input) { return fromApiBiller(await request(`/admin/billers/${id}`, { method: "PATCH", body: toApiBiller(input) })) },
  async setBillerStatus(id, status) { return fromApiBiller(await request(`/admin/billers/${id}`, { method: "PATCH", body: { status } })) },
  async listCategories() { return (await request("/admin/bill-categories")).map(fromApiCategory) },
  async createCategory(input) { return fromApiCategory(await request("/admin/bill-categories", { method: "POST", body: toApiCategory(input) })) },
  async updateCategory(id, input) { return fromApiCategory(await request(`/admin/bill-categories/${id}`, { method: "PUT", body: toApiCategory(input) })) },
}
