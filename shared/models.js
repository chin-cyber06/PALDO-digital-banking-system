/**
 * Frontend data models (JSDoc only). Money is ALWAYS integer centavos
 * inside the frontend (PHP 48,250.75 -> 4825075). Adapters in services/adapters
 * convert from/to whatever the backend sends.
 *
 * @typedef {"savings"|"checking"} AccountType
 * @typedef {"active"|"frozen"|"closed"} AccountStatus
 *
 * @typedef {Object} Account
 * @property {string} id            Internal id (never shown to customers)
 * @property {string} accountNumber 16 digits
 * @property {AccountType} accountType
 * @property {AccountStatus} status
 * @property {number} balance       Integer centavos
 * @property {string} updatedAt     ISO timestamp
 *
 * @typedef {Object} PaldoLookupResult
 * @property {string} accountId
 * @property {string} holderName
 * @property {string} bank
 */
export {}

/**
 * @typedef {"customer"|"admin"} Role
 *
 * @typedef {Object} UserProfile
 * @property {number|string} [userId]   Internal id (never shown to customers)
 * @property {string} fullName
 * @property {string} email
 * @property {string} username
 * @property {string} [phone]
 * @property {string} [dateOfBirth]  YYYY-MM-DD
 * @property {string} [address]
 * @property {Role} role
 * @property {"active"|"locked"|"deactivated"} status
 * @property {string} createdAt
 * @property {string} lastPasswordChange
 *
 * @typedef {Object} AuthSession
 * @property {UserProfile} user
 * @property {string} accessToken
 * @property {string} [expiresAt]
 *
 * @typedef {Object} NotificationItem
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string} icon        AppIcon name
 * @property {string} createdAt   ISO timestamp
 * @property {boolean} read
 * @property {string} [link]      In-app path to open on click
 */

/**
 * @typedef {"deposit"|"withdrawal"|"transfer"|"bill_payment"|"goal_contribution"|"goal_refund"} TransactionType
 * @typedef {"completed"|"pending"|"failed"|"reversed"} TransactionStatus
 *
 * @typedef {Object} Transaction
 * @property {string} id
 * @property {string} reference        reference_no shown to customers
 * @property {string} description
 * @property {TransactionType} type
 * @property {"credit"|"debit"} direction
 * @property {number} amount           Integer centavos (> 0)
 * @property {number} fee              Integer centavos (>= 0)
 * @property {number} balanceAfter     Integer centavos
 * @property {TransactionStatus} status
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {string} accountId
 * @property {Object} [detail]         Subtype data: recipientName/recipientAccount/recipientBank/
 *                                     recipientAccountId/note | biller/billCategory/accountReference | goalName/goalId
 *
 * @typedef {Object} Goal
 * @property {string} id
 * @property {string} name
 * @property {string} accountId
 * @property {number} targetAmount     Integer centavos
 * @property {number} savedAmount      Integer centavos (completed contributions)
 * @property {string} targetDate       YYYY-MM-DD
 * @property {string} iconColor        red | rose | gold | blue
 * @property {"active"|"completed"|"cancelled"} status
 */

/**
 * @typedef {Object} Beneficiary
 * @property {string} id
 * @property {string} name
 * @property {string} nickname
 * @property {string} accountNumber   8-16 digits (16 for PALDO accounts)
 * @property {string} bankName
 * @property {string} [accountId]     Present for PALDO accounts (internal transfers)
 */

/**
 * @typedef {Object} BillCategory
 * @property {string} id
 * @property {string} name
 * @property {string} icon        Glyph shown on the category tile
 *
 * @typedef {Object} Biller
 * @property {string} id
 * @property {string} categoryId
 * @property {string} category       Category name
 * @property {string} name
 * @property {string} referenceLabel e.g. "10-digit account number"
 * @property {string} referencePattern  Regular expression source, e.g. "^\\d{10}$"
 * @property {number} minAmount      Integer centavos
 * @property {number} maxAmount      Integer centavos
 * @property {"active"|"inactive"} status
 */
