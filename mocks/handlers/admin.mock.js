import { delay } from "../delay.js"
import { readBillers, readCategories, writeBillers, writeCategories } from "./bills.mock.js"
import { currentRecord } from "./users.js"
import { ApiError } from "~~/shared/errors.js"
import { BILLER_STATUSES } from "~~/shared/constants.js"

const invalid = (fields) => new ApiError({ status: 422, code: "VALIDATION_ERROR", message: "Please review the highlighted fields.", fields })
const requireAdmin = () => {
  if (currentRecord()?.role !== "admin") throw new ApiError({ status: 403, code: "FORBIDDEN", message: "You don’t have access to this." })
}
const named = (items, name, ignoreId, same = () => true) =>
  items.some((item) => item.id !== ignoreId && same(item) && item.name.trim().toLowerCase() === name.trim().toLowerCase())
const withCategory = (biller) => ({ ...biller, category: readCategories().find((c) => c.id === biller.categoryId)?.name ?? "" })

function checkBiller(input, ignoreId) {
  const fields = {}
  if (!readCategories().some((c) => c.id === input.categoryId)) fields.categoryId = "Choose a category."
  if (!input.name?.trim()) fields.name = "Biller name is required."
  else if (named(readBillers(), input.name, ignoreId, (b) => b.categoryId === input.categoryId)) fields.name = "A biller with this name already exists in this category."
  if (!input.referenceLabel?.trim()) fields.referenceLabel = "Reference label is required."
  try { new RegExp(input.referencePattern) } catch { fields.referencePattern = "Enter a valid pattern." }
  if (!input.referencePattern?.trim()) fields.referencePattern = "Reference pattern is required."
  if (!Number.isInteger(input.minAmount) || input.minAmount < 0) fields.minAmount = "Minimum can’t be negative."
  if (!Number.isInteger(input.maxAmount) || input.maxAmount <= 0) fields.maxAmount = "Enter a maximum amount."
  else if (Number.isInteger(input.minAmount) && input.maxAmount < input.minAmount) fields.maxAmount = "Maximum can’t be below the minimum."
  if (!BILLER_STATUSES.includes(input.status)) fields.status = "Choose a status."
  if (Object.keys(fields).length) throw invalid(fields)
}
const pickBiller = (i) => ({ categoryId: i.categoryId, name: i.name.trim(), referenceLabel: i.referenceLabel.trim(), referencePattern: i.referencePattern.trim(), minAmount: i.minAmount, maxAmount: i.maxAmount, status: i.status })

function checkCategory(input, ignoreId) {
  const fields = {}
  if (!input.name?.trim()) fields.name = "Category name is required."
  else if (named(readCategories(), input.name, ignoreId)) fields.name = "A bill category with this name already exists."
  if (!input.icon) fields.icon = "Choose an icon."
  if (Object.keys(fields).length) throw invalid(fields)
}

// Admin writes go to the same GLOBAL collections customers read from.
export const adminMock = {
  async listBillers() { await delay(350); requireAdmin(); return readBillers().map(withCategory) },
  async createBiller(input) {
    await delay(500); requireAdmin(); checkBiller(input)
    const biller = { id: `biller-${Date.now().toString(36)}`, ...pickBiller(input) }
    writeBillers([...readBillers(), biller])
    return withCategory(biller)
  },
  async updateBiller(id, input) {
    await delay(500); requireAdmin()
    if (!readBillers().some((b) => b.id === id)) throw new ApiError({ status: 404, code: "BILLER_NOT_FOUND", message: "Biller not found." })
    checkBiller(input, id)
    const updated = { id, ...pickBiller(input) }
    writeBillers(readBillers().map((b) => (b.id === id ? updated : b)))
    return withCategory(updated)
  },
  async setBillerStatus(id, status) {
    await delay(350); requireAdmin()
    const existing = readBillers().find((b) => b.id === id)
    if (!existing) throw new ApiError({ status: 404, code: "BILLER_NOT_FOUND", message: "Biller not found." })
    if (!BILLER_STATUSES.includes(status)) throw invalid({ status: "Choose a status." })
    writeBillers(readBillers().map((b) => (b.id === id ? { ...b, status } : b)))
    return withCategory({ ...existing, status })
  },
  async listCategories() { await delay(300); requireAdmin(); return readCategories() },
  async createCategory(input) {
    await delay(400); requireAdmin(); checkCategory(input)
    const category = { id: `category-${Date.now().toString(36)}`, name: input.name.trim(), icon: input.icon }
    writeCategories([...readCategories(), category])
    return category
  },
  async updateCategory(id, input) {
    await delay(400); requireAdmin()
    if (!readCategories().some((c) => c.id === id)) throw new ApiError({ status: 404, code: "CATEGORY_NOT_FOUND", message: "Category not found." })
    checkCategory(input, id)
    const updated = { id, name: input.name.trim(), icon: input.icon }
    writeCategories(readCategories().map((c) => (c.id === id ? updated : c)))
    return updated
  },
}
