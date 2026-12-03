import { accountsService } from "./accounts.service.js"
import { authService } from "./auth.service.js"
import { notificationsService } from "./notifications.service.js"
import { transactionsService } from "./transactions.service.js"
import { goalsService } from "./goals.service.js"
import { depositsService } from "./deposits.service.js"
import { withdrawalsService } from "./withdrawals.service.js"
import { transfersService } from "./transfers.service.js"
import { beneficiariesService } from "./beneficiaries.service.js"
import { billsService } from "./bills.service.js"
import { profileService } from "./profile.service.js"
import { settingsService } from "./settings.service.js"
import { sessionsService } from "./sessions.service.js"
import { adminService } from "./admin.service.js"
import { devtoolsService } from "./devtools.service.js"
import { accountsMock } from "../mocks/handlers/accounts.mock.js"
import { authMock } from "../mocks/handlers/auth.mock.js"
import { notificationsMock } from "../mocks/handlers/notifications.mock.js"
import { transactionsMock } from "../mocks/handlers/transactions.mock.js"
import { goalsMock } from "../mocks/handlers/goals.mock.js"
import { depositsMock } from "../mocks/handlers/deposits.mock.js"
import { withdrawalsMock } from "../mocks/handlers/withdrawals.mock.js"
import { transfersMock } from "../mocks/handlers/transfers.mock.js"
import { beneficiariesMock } from "../mocks/handlers/beneficiaries.mock.js"
import { billsMock } from "../mocks/handlers/bills.mock.js"
import { profileMock } from "../mocks/handlers/profile.mock.js"
import { settingsMock } from "../mocks/handlers/settings.mock.js"
import { sessionsMock } from "../mocks/handlers/sessions.mock.js"
import { adminMock } from "../mocks/handlers/admin.mock.js"
import { devtoolsMock } from "../mocks/handlers/devtools.mock.js"

// Every domain exposes ONE interface with two implementations (real + mock).
// Stores import `services` and never know which one is active.
// NUXT_PUBLIC_USE_MOCKS switches them at startup (see app/plugins/00.services.client.js).
let useMocks = true

export function configureServices({ useMocks: flag }) {
  useMocks = flag
}

const pick = (real, mock) => new Proxy({}, { get: (_, key) => (useMocks ? mock : real)[key] })

export const services = {
  auth: pick(authService, authMock),
  accounts: pick(accountsService, accountsMock),
  notifications: pick(notificationsService, notificationsMock),
  transactions: pick(transactionsService, transactionsMock),
  goals: pick(goalsService, goalsMock),
  deposits: pick(depositsService, depositsMock),
  withdrawals: pick(withdrawalsService, withdrawalsMock),
  transfers: pick(transfersService, transfersMock),
  beneficiaries: pick(beneficiariesService, beneficiariesMock),
  bills: pick(billsService, billsMock),
  profile: pick(profileService, profileMock),
  settings: pick(settingsService, settingsMock),
  sessions: pick(sessionsService, sessionsMock),
  admin: pick(adminService, adminMock),
  devtools: pick(devtoolsService, devtoolsMock),
}

