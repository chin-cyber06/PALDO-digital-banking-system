// PROPOSED backend shape (snake_case, money as decimal PHP numbers, subtype rows nested)
// -> frontend Transaction (integer centavos, one `detail` object).
const centavos = (value) => Math.round(Number(value ?? 0) * 100)

export function fromApiTransaction(raw) {
  const transfer = raw.transfer
  const bill = raw.bill_payment
  const goal = raw.goal_contribution
  let detail
  if (transfer) {
    detail = {
      recipientName: transfer.recipient_name,
      recipientAccount: transfer.recipient_account,
      recipientBank: transfer.recipient_bank,
      recipientAccountId: transfer.recipient_account_id ?? undefined,
      note: transfer.note ?? undefined,
    }
  } else if (bill) {
    detail = { biller: bill.biller_name, billCategory: bill.category_name, accountReference: bill.account_reference }
  } else if (goal) {
    detail = { goalName: goal.goal_name, goalId: goal.goal_id }
  }
  return {
    id: raw.transaction_id ?? raw.id,
    reference: raw.reference_no,
    description: raw.description,
    type: raw.type,
    direction: raw.direction,
    amount: centavos(raw.amount),
    fee: centavos(raw.fee),
    balanceAfter: centavos(raw.balance_after),
    status: raw.status,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    accountId: raw.account_id,
    detail,
  }
}
