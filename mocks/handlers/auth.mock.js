import { getMockNamespace, saveCollection, setMockNamespace, resetDemoData } from "../db.js"
import { delay } from "../delay.js"
import { writeAccounts } from "./accounts.mock.js"
import { writeTransactions } from "./transactions.mock.js"
import { writeGoals } from "./goals.mock.js"
import { writeBeneficiaries } from "./beneficiaries.mock.js"
import { createSession, endCurrentSession, writeSessions } from "./sessions.mock.js"
import { addRegisteredUser, allUsers, currentRecord, findUser, hashPassword, isSeedUser, toPublicUser, verifyPassword } from "./users.js"
import { ApiError } from "~~/shared/errors.js"
import { describeBrowser } from "~~/shared/device.js"

// DEMO AUTH ONLY. This file simulates a login server so the UI can be built without a backend.
//  - Seed users (mocks/data/users.json) carry a plain-text sample password because they are
//    public fixtures. NEVER put a real password in that file: it ships inside the browser bundle.
//  - Users who register here are saved in this browser's localStorage with a salted hash
//    (not plain text). Real password storage and checking belongs to the backend.

const makeToken = (username) => `mock.${username.toLowerCase()}.${Date.now().toString(36)}`
const usernameFromToken = (token) => (/^mock\.([^.]+)\./.exec(token || "") || [])[1]
const device = () => describeBrowser(globalThis.navigator?.userAgent ?? "")

const startSession = (record) => {
  setMockNamespace(record.username)
  createSession(device())
  return {
    user: toPublicUser(record),
    accessToken: makeToken(record.username),
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  }
}

/** A brand-new customer: one empty savings account, no history, no goals, no beneficiaries. */
export function initCustomerData(createdAt = new Date().toISOString()) {
  writeAccounts([
    {
      id: `acc-${Date.now()}`,
      accountNumber: "5" + Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join(""),
      accountType: "savings",
      status: "active",
      balance: 0,
      updatedAt: createdAt,
    },
  ])
  writeTransactions([])
  saveCollection("notification_anchor", Date.now())
  writeGoals([])
  writeBeneficiaries([])
  writeSessions([])
}

/** Sample-data reset for the signed-in mock user (sample users get their seed data back). */
export function resetCurrentUserData() {
  const record = currentRecord()
  resetDemoData()
  if (record && !isSeedUser(record.username)) initCustomerData()
  createSession(device()) // the browser stays signed in
}

/**
 * Re-authentication for sensitive actions (deposit / withdraw). Uses 422, not 401, because the
 * app treats 401 as "session expired" and would log the customer out.
 */
export async function verifyCurrentPassword(password) {
  const record = findUser(getMockNamespace())
  if (!record || !(await verifyPassword(record, password ?? ""))) {
    throw new ApiError({ status: 422, code: "INVALID_PASSWORD", message: "Incorrect password.", fields: { password: "Incorrect password." } })
  }
}

export const authMock = {
  async login({ identity, password }) {
    await delay(650)
    const record = findUser(identity)
    // Same message for "no such user" and "wrong password" so accounts can't be probed.
    if (!record || !(await verifyPassword(record, password))) {
      throw new ApiError({ status: 401, code: "INVALID_CREDENTIALS", message: "Incorrect email, username or password." })
    }
    if (record.status === "locked")
      throw new ApiError({ status: 423, code: "ACCOUNT_LOCKED", message: "This account is locked after multiple unsuccessful login attempts." })
    if (record.status === "deactivated")
      throw new ApiError({ status: 403, code: "ACCOUNT_DEACTIVATED", message: "This account has been deactivated and cannot sign in." })
    return startSession(record)
  },

  async register(payload) {
    await delay(1000)
    const fields = {}
    if (findUser(payload.email)) fields.email = "Email already taken."
    if (findUser(payload.username)) fields.username = "Username already taken."
    if (Object.keys(fields).length)
      throw new ApiError({ status: 409, code: "VALIDATION_ERROR", message: "Please review the highlighted fields.", fields })

    const createdAt = new Date().toISOString()
    const record = {
      userId: Math.max(0, ...allUsers().map((user) => user.userId ?? 0)) + 1,
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      username: payload.username,
      passwordHash: await hashPassword(payload.username, payload.password),
      phone: payload.phone,
      dateOfBirth: payload.dateOfBirth,
      address: payload.address || undefined,
      role: "customer",
      status: "active",
      createdAt,
      lastPasswordChange: createdAt,
    }
    addRegisteredUser(record)
    setMockNamespace(record.username)
    initCustomerData(createdAt)
    return startSession(record)
  },

  async logout() {
    await delay(150)
    endCurrentSession()
  },

  async forgotPassword() {
    await delay(700) // demo: no email is actually sent
  },

  async me(token) {
    await delay(200)
    const username = usernameFromToken(token)
    const record = username && findUser(username)
    if (!record || record.status !== "active")
      throw new ApiError({ status: 401, code: "UNAUTHENTICATED", message: "Your session has expired. Please log in again." })
    setMockNamespace(record.username)
    return toPublicUser(record)
  },
}
