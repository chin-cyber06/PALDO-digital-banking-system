export const fromApiBeneficiary = (raw) => ({
  id: raw.beneficiary_id ?? raw.id,
  name: raw.name,
  nickname: raw.nickname,
  accountNumber: raw.account_number,
  bankName: raw.bank_name,
  accountId: raw.account_id ?? undefined,
})
export const toApiBeneficiary = (input) => ({
  name: input.name,
  nickname: input.nickname,
  account_number: input.accountNumber,
  bank_name: input.bankName,
})
