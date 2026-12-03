import seed from "../data/beneficiaries.json"
import { loadCollection, saveCollection } from "../db.js"
import { delay } from "../delay.js"
import { ApiError } from "~~/shared/errors.js"

const KEY = "beneficiaries"
export const readBeneficiaries = () => loadCollection(KEY, seed)
export const writeBeneficiaries = (items) => saveCollection(KEY, items)

const duplicate = (items, input, ignoreId) =>
  items.some((item) => item.id !== ignoreId && item.accountNumber === input.accountNumber && item.bankName.toLowerCase() === input.bankName.toLowerCase())
const dupError = () =>
  new ApiError({ status: 409, code: "DUPLICATE_BENEFICIARY", message: "You already saved this account.", fields: { accountNumber: "You already saved this account." } })

export const beneficiariesMock = {
  async list() {
    await delay(350)
    return readBeneficiaries()
  },
  async create(input) {
    await delay(400)
    const items = readBeneficiaries()
    if (duplicate(items, input)) throw dupError()
    const created = { id: `beneficiary-${Date.now().toString(36)}`, ...input }
    writeBeneficiaries([...items, created])
    return created
  },
  async update(id, input) {
    await delay(400)
    const items = readBeneficiaries()
    if (!items.some((item) => item.id === id)) throw new ApiError({ status: 404, code: "BENEFICIARY_NOT_FOUND", message: "Beneficiary not found." })
    if (duplicate(items, input, id)) throw dupError()
    const updated = { ...items.find((item) => item.id === id), ...input }
    writeBeneficiaries(items.map((item) => (item.id === id ? updated : item)))
    return updated
  },
  async remove(id) {
    await delay(300)
    writeBeneficiaries(readBeneficiaries().filter((item) => item.id !== id))
  },
}
