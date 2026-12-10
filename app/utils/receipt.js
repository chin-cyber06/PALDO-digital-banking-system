import { TAGLINE } from "~~/config/app.js"
import { formatDateTime, maskAccountNumber } from "~/utils/format.js"
import { formatMoney } from "~/utils/money.js"
import { TYPE_LABELS } from "~/utils/transactions.js"

const cap = (text = "") => text.charAt(0).toUpperCase() + text.slice(1)

/** Turns a transaction into what a receipt shows. Balance is deliberately NOT included (privacy when shared). */
export function receiptFromTransaction(tx, { accountText = "Account" } = {}) {
  const d = tx.detail ?? {}
  const success = tx.status === "completed"
  const lines = [[tx.type === "deposit" || tx.type === "goal_refund" ? "To account" : "From account", accountText]]

  if (tx.type === "transfer") {
    lines.push(["Recipient", d.recipientName ?? "—"])
    lines.push(["Recipient account", `${d.recipientBank ?? ""} ${maskAccountNumber(d.recipientAccount)}`.trim()])
    if (d.note) lines.push(["Note", d.note])
  } else if (tx.type === "bill_payment") {
    lines.push(["Biller", d.biller ?? tx.description], ["Account reference", d.accountReference ?? "—"])
  } else if (tx.type === "goal_contribution" || tx.type === "goal_refund") {
    lines.push(["Goal", d.goalName ?? tx.description])
  } else {
    lines.push(["Description", tx.description])
  }

  lines.push(["Fee", formatMoney(tx.fee)])
  if (success && tx.fee > 0) lines.push(["Total debited", formatMoney(tx.amount + tx.fee)])
  lines.push(["Reference no.", tx.reference], ["Status", cap(tx.status)], ["Date", formatDateTime(tx.createdAt)])

  return {
    title: `${TYPE_LABELS[tx.type] ?? "Transaction"} ${success ? "complete" : "unsuccessful"}`,
    success,
    status: tx.status,
    amount: tx.amount,
    reference: tx.reference,
    lines,
  }
}

export function receiptText(receipt, { simulated = false } = {}) {
  const rows = receipt.lines.map(([label, value]) => `${label}: ${value}`)
  return [
    `PALDO · ${receipt.title}`,
    `Amount: ${formatMoney(receipt.amount)}`,
    ...rows,
    "",
    TAGLINE,
    ...(simulated ? ["Simulated transaction. Not an official bank document."] : []),
  ].join("\n")
}

export const receiptFilename = (receipt) => `paldo-receipt-${receipt.reference}.png`

// ---- browser-only helpers (canvas / share / download) ----

function fit(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let out = text
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1)
  return `${out}…`
}

/** Draws the receipt as an image (no libraries needed). */
export function renderReceiptCanvas(receipt, { simulated = false, scale = 2 } = {}) {
  const W = 640
  const pad = 40
  const rowH = 36
  const H = 330 + receipt.lines.length * rowH + (simulated ? 110 : 90)
  const canvas = document.createElement("canvas")
  canvas.width = W * scale
  canvas.height = H * scale
  const ctx = canvas.getContext("2d")
  ctx.scale(scale, scale)

  ctx.fillStyle = "#fff7f7"
  ctx.fillRect(0, 0, W, H)
  const gradient = ctx.createLinearGradient(0, 0, W, 180)
  gradient.addColorStop(0, "#ff4d5e")
  gradient.addColorStop(0.55, "#d90429")
  gradient.addColorStop(1, "#8d0b1f")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, W, 170)

  ctx.fillStyle = "#fff"
  ctx.font = "800 34px Poppins, Inter, sans-serif"
  ctx.fillText("PALDO", pad, 72)
  ctx.font = "600 14px Inter, sans-serif"
  ctx.fillText(TAGLINE, pad, 98)
  ctx.font = "700 12px Inter, sans-serif"
  ctx.fillText(receipt.success ? "TRANSACTION RECEIPT" : "UNSUCCESSFUL TRANSACTION", pad, 142)

  ctx.fillStyle = "#1a0b0d"
  ctx.font = "800 40px Poppins, Inter, sans-serif"
  ctx.fillText(formatMoney(receipt.amount), pad, 232)
  ctx.font = "700 15px Inter, sans-serif"
  ctx.fillStyle = receipt.success ? "#16834c" : "#c82c4a"
  ctx.fillText(receipt.success ? "✓ Completed" : "× Failed · no money was deducted", pad, 264)

  let y = 316
  receipt.lines.forEach(([label, value]) => {
    ctx.fillStyle = "#6b5559"
    ctx.font = "500 14px Inter, sans-serif"
    ctx.textAlign = "left"
    ctx.fillText(label, pad, y)
    ctx.fillStyle = "#1a0b0d"
    ctx.font = "600 14px Inter, sans-serif"
    ctx.textAlign = "right"
    ctx.fillText(fit(ctx, String(value), W - pad * 2 - 170), W - pad, y)
    ctx.strokeStyle = "#f1d5d8"
    ctx.beginPath()
    ctx.moveTo(pad, y + 14)
    ctx.lineTo(W - pad, y + 14)
    ctx.stroke()
    y += rowH
  })

  ctx.textAlign = "center"
  ctx.fillStyle = "#6b5559"
  ctx.font = "500 12px Inter, sans-serif"
  ctx.fillText("Thank you for banking with PALDO.", W / 2, y + 34)
  if (simulated) ctx.fillText("Simulated transaction. Not an official bank document.", W / 2, y + 58)
  return canvas
}

const toBlob = (canvas) => new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not create the image."))), "image/png"))

export async function downloadReceipt(receipt, options) {
  const blob = await toBlob(renderReceiptCanvas(receipt, options))
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = receiptFilename(receipt)
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** @returns {"shared"|"copied"|"cancelled"} */
export async function shareReceipt(receipt, options) {
  const text = receiptText(receipt, options)
  try {
    if (navigator.share) {
      if (navigator.canShare) {
        const file = new File([await toBlob(renderReceiptCanvas(receipt, options))], receiptFilename(receipt), { type: "image/png" })
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: "PALDO receipt", text: receipt.title })
          return "shared"
        }
      }
      await navigator.share({ title: "PALDO receipt", text })
      return "shared"
    }
  } catch (error) {
    if (error?.name === "AbortError") return "cancelled"
  }
  await navigator.clipboard.writeText(text) // may throw: the caller reports it
  return "copied"
}
