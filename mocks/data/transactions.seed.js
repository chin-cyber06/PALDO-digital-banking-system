// Generates 24 sample transactions, newest first, dated relative to "now" so the
// dashboard's 7D/30D charts always have data. Amounts are integer centavos.
const DAY = 86400000
const BILLERS = [
  { name: "Metro Power & Light", category: "Electricity", amount: 238000, ref: "8234500123" },
  { name: "FiberLink Home", category: "Internet", amount: 149900, ref: "FL90021144" },
  { name: "AquaFlow Water District", category: "Water", amount: 86000, ref: "551200987" },
  { name: "TeleGo Mobile", category: "Mobile Load", amount: 45000, ref: "09171234567" },
]
const BILL_ORDER = [0, 1, 2, 1, 3, 0]
const TRANSFERS = [
  { name: "Maria Reyes", account: "1024783456001234", bank: "PALDO", accountId: "acc-maria", note: "For Mama", fee: 0 },
  { name: "Juan Dela Cruz", account: "5021783400019843", bank: "BPI", accountId: undefined, note: "Shared expenses", fee: 1500 },
  { name: "Maria Reyes", account: "1024783456001234", bank: "PALDO", accountId: "acc-maria", note: "For Mama", fee: 0 },
]
const GOALS = [
  { id: "goal-laptop", name: "Laptop Fund" },
  { id: "goal-emergency", name: "Emergency Fund" },
  { id: "goal-laptop", name: "Laptop Fund" },
]
const pad = (n, size) => String(n).padStart(size, "0")

export function buildSeedTransactions(now = Date.now(), count = 24) {
  const counters = { bill: 0, transfer: 0, goal: 0 }
  return Array.from({ length: count }, (_, i) => {
    const slot = i % 8
    const createdAt = new Date(now - i * 2 * DAY - 3600000)
    const variation = (i % 3) * 10000
    let type, direction = "debit", description, amount, fee = 0, detail

    if (slot === 0 || slot === 2) {
      const biller = BILLERS[BILL_ORDER[counters.bill++ % BILL_ORDER.length]]
      type = "bill_payment"
      description = biller.name
      amount = biller.amount
      detail = { biller: biller.name, billCategory: biller.category, accountReference: biller.ref }
    } else if (slot === 1 || slot === 7) {
      type = "deposit"
      direction = "credit"
      description = slot === 1 ? "Allowance deposit" : "Scholarship deposit"
      amount = (slot === 1 ? 500000 : 850000) + variation
    } else if (slot === 3 || slot === 6) {
      type = "withdrawal"
      description = slot === 3 ? "ATM withdrawal · Katipunan" : "ATM withdrawal · Cubao"
      amount = (slot === 3 ? 200000 : 100000) + variation
    } else if (slot === 4) {
      const transfer = TRANSFERS[counters.transfer++ % TRANSFERS.length]
      type = "transfer"
      description = transfer.name
      amount = 120000 + variation
      fee = transfer.fee
      detail = {
        recipientName: transfer.name,
        recipientAccount: transfer.account,
        recipientBank: transfer.bank,
        recipientAccountId: transfer.accountId,
        note: transfer.note,
      }
    } else {
      const goal = GOALS[counters.goal++ % GOALS.length]
      type = "goal_contribution"
      description = goal.name
      amount = 200000 + variation
      detail = { goalName: goal.name, goalId: goal.id }
    }

    const status = i === 6 ? "failed" : i === 10 ? "pending" : i === 14 ? "reversed" : "completed"
    const ymd = `${createdAt.getFullYear()}${pad(createdAt.getMonth() + 1, 2)}${pad(createdAt.getDate(), 2)}`
    return {
      id: `txn-${i}`,
      reference: `PLD-${ymd}-${pad(i + 1, 4)}`,
      description,
      type,
      direction,
      amount,
      fee,
      balanceAfter: 4825075 - i * 53500,
      status,
      createdAt: createdAt.toISOString(),
      updatedAt: status === "pending" ? createdAt.toISOString() : new Date(createdAt.getTime() + 90000).toISOString(),
      accountId: i % 3 ? "acc-savings" : "acc-checking",
      detail,
    }
  })
}
