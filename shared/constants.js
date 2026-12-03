// Domain constants shared by services, mocks, schemas and UI.

// From the PALDO handoff (ERD v1.2). Enforce on client AND server.
export const FIELD_LIMITS = {
  accountNumber: 16,
  referenceNo: 30,
  note: 100,
  username: 50,
  email: 150,
  fullName: 100,
  phone: 20,
}

// Fees in integer centavos. The backend is authoritative; the UI uses these to show the
// fee BEFORE the customer confirms.
export const FEES = { internalTransfer: 0, externalTransfer: 1500, withdrawal: 0 }

export const DEPOSIT_METHODS = {
  bank: "External bank transfer",
  card: "Debit card",
  cash: "Cash deposit",
}
export const OTP_LENGTH = 6
export const SAME_BANK = "PALDO"

export const GOAL_COLORS = ["red", "rose", "gold", "blue"]

export const BILLER_STATUSES = ["active", "inactive"]
export const CATEGORY_ICONS = [
  ["⚡", "Electricity"],
  ["◉", "Water"],
  ["⌁", "Internet"],
  ["▣", "Mobile Load"],
  ["₱", "Other"],
]
