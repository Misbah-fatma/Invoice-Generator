import type { Line, SalesDoc } from './types.ts'

export type LineTotal = Line & {
  gross: number
  discount: number
  net: number
  taxable: number
  vat: number
  total: number
}

export type VatBucket = {
  rate: number
  taxable: number
  vat: number
}

export type DocTotals = {
  lines: LineTotal[]
  subtotal: number
  itemDiscounts: number
  afterItem: number
  overall: number
  totalDiscount: number
  taxable: number
  vat: number
  grand: number
  buckets: VatBucket[]
}

export function round2(value: number) {
  if (!Number.isFinite(value)) return 0
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function calcDocument(doc: Pick<SalesDoc, 'lines' | 'overallDiscountPct'>): DocTotals {
  const prepared = doc.lines.map((line) => {
    const qty = Number.isFinite(line.qty) ? line.qty : 0
    const price = Number.isFinite(line.unitPrice) ? line.unitPrice : 0
    const discountPct = clampPct(line.discountPct)
    const gross = round2(qty * price)
    const discount = round2(gross * (discountPct / 100))
    const net = round2(gross - discount)
    return { ...line, qty, unitPrice: price, discountPct, gross, discount, net }
  })

  const subtotal = round2(prepared.reduce((sum, line) => sum + line.gross, 0))
  const itemDiscounts = round2(prepared.reduce((sum, line) => sum + line.discount, 0))
  const afterItem = round2(subtotal - itemDiscounts)
  const overallPct = clampPct(doc.overallDiscountPct)
  const overall = round2(afterItem * (overallPct / 100))
  const targetTaxable = round2(afterItem - overall)
  const factor = afterItem === 0 ? 0 : targetTaxable / afterItem

  const lines: LineTotal[] = prepared.map((line) => {
    const taxable = round2(line.net * factor)
    const vat = round2(taxable * (clampPct(line.vatRate) / 100))
    return {
      ...line,
      vatRate: clampPct(line.vatRate),
      taxable,
      vat,
      total: round2(taxable + vat),
    }
  })

  const taxableSum = round2(lines.reduce((sum, line) => sum + line.taxable, 0))
  const last = lines[lines.length - 1]
  if (last && taxableSum !== targetTaxable) {
    last.taxable = round2(last.taxable + (targetTaxable - taxableSum))
    last.vat = round2(last.taxable * (last.vatRate / 100))
    last.total = round2(last.taxable + last.vat)
  }

  const vat = round2(lines.reduce((sum, line) => sum + line.vat, 0))
  const buckets = new Map<number, VatBucket>()
  for (const line of lines) {
    const current = buckets.get(line.vatRate) ?? { rate: line.vatRate, taxable: 0, vat: 0 }
    current.taxable = round2(current.taxable + line.taxable)
    current.vat = round2(current.vat + line.vat)
    buckets.set(line.vatRate, current)
  }

  return {
    lines,
    subtotal,
    itemDiscounts,
    afterItem,
    overall,
    totalDiscount: round2(itemDiscounts + overall),
    taxable: targetTaxable,
    vat,
    grand: round2(targetTaxable + vat),
    buckets: [...buckets.values()].sort((a, b) => b.rate - a.rate),
  }
}

export function balanceDue(invoice: SalesDoc, credits: SalesDoc[]) {
  const grand = calcDocument(invoice).grand
  const creditSum = credits.reduce((sum, credit) => sum + calcDocument(credit).grand, 0)
  return round2(Math.max(0, grand - (invoice.amountPaid || 0) - creditSum))
}

function clampPct(value: number) {
  if (!Number.isFinite(value) || value < 0) return 0
  if (value > 100) return 100
  return value
}
