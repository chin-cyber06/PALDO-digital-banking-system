import { readAccounts, writeAccounts } from "./accounts.mock.js"
import { readTransactions, writeTransactions } from "./transactions.mock.js"
import { loadCollection, saveCollection } from "../db.js"
import { ApiError } from "~~/shared/errors.js"

// The mock "database transaction": the account balance, accounts.updated_at and the new
// transactions row change together or not at all (matches the handoff's rule).
const pad = (n, size) => String(n).padStart(size, "0")

export function nextReference(items, now = new Date()) {
  const seq = items.reduce((max, t) => {
    const n = Number(String(t.reference).split("-").pop())
    return Number.isFinite(n) && n > max ? n : max
  }, 0) + 1
  return `PLD-${now.getFullYear()}${pad(now.getMonth() + 1, 2)}${pad(now.getDate(), 2)}-${pad(seq, 4)}`
}

/**
 * Validates and records one money movement; returns the new transaction.
 * Debits are checked against the balance even when the outcome is "failed".
 */
export function postTransaction({ accountId, type, direction, amount, fee = 0, description, detail, status = "completed", creditAccountId }) {
  const accounts = readAccounts()
  const account = accounts.find((item) => item.id === accountId)
  if (!account) throw new ApiError({ status: 404, code: "ACCOUNT_NOT_FOUND", message: "Account not found." })
  if (account.status !== "active")
    throw new ApiError({ status: 403, code: "ACCOUNT_NOT_ACTIVE", message: `This account is ${account.status}. Money movement is blocked.` })
  if (!Number.isInteger(amount) || amount <= 0)
    throw new ApiError({ status: 422, code: "INVALID_AMOUNT", message: "Enter an amount greater than ₱0.00.", fields: { amount: "Enter an amount greater than ₱0.00." } })
  if (direction === "debit" && amount + fee > account.balance)
    throw new ApiError({ status: 422, code: "INSUFFICIENT_FUNDS", message: "Insufficient funds for this transaction.", fields: { amount: "Insufficient funds for the amount and fee." } })

  const now = new Date().toISOString()
  const moves = status === "completed"
  const balance = moves ? account.balance + (direction === "credit" ? amount : -(amount + fee)) : account.balance
  writeAccounts(
    accounts.map((item) => {
      if (item.id === accountId) return { ...item, balance, updatedAt: now }
      if (moves && item.id === creditAccountId && item.status === "active") return { ...item, balance: item.balance + amount, updatedAt: now }
      return item
    }),
  )

  const items = readTransactions()
  const transaction = {
    id: `txn-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    reference: nextReference(items),
    description,
    type,
    direction,
    amount,
    fee,
    balanceAfter: balance,
    status,
    createdAt: now,
    updatedAt: now,
    accountId,
    detail,
  }
  writeTransactions([transaction, ...items])
  return transaction
}

/** Same idempotency key => same result, never a second charge (double-click / retry safe). */
export function once(key, run) {
  if (!key) return run()
  const seen = loadCollection("idempotency", {})
  if (seen[key]) {
    const existing = readTransactions().find((t) => t.id === seen[key])
    if (existing) return existing
  }
  const transaction = run()
  saveCollection("idempotency", { ...seen, [key]: transaction.id })
  return transaction
}
