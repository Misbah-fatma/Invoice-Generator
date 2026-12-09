import { DOC_META } from './meta.ts'
import { addDays, todayISO } from './format.ts'
import type { Company, DocKind, Line, SalesDoc } from './types.ts'

export function blankLine(): Line {
  return {
    id: crypto.randomUUID(),
    productId: '',
    sku: '',
    description: '',
    descriptionAr: '',
    uom: 'Pcs',
    qty: 1,
    unitPrice: 0,
    discountPct: 0,
    vatRate: 15,
  }
}

export function nextCode(numbers: string[], prefix: string) {
  const year = new Date().getFullYear()
  const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`)
  let max = 0
  for (const number of numbers) {
    const match = pattern.exec(number)
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `${prefix}-${year}-${String(max + 1).padStart(4, '0')}`
}

export function nextNumber(docs: SalesDoc[], kind: DocKind) {
  const prefix = DOC_META[kind].prefix
  return nextCode(
    docs.filter((doc) => doc.kind === kind).map((doc) => doc.number),
    prefix,
  )
}

export function blankDocument(kind: DocKind, number: string, company: Company): SalesDoc {
  const meta = DOC_META[kind]
  const date = todayISO()
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    kind,
    number,
    revision: kind === 'quotation' ? 'REV-00' : '',
    date,
    validUntil: meta.hasValidity ? addDays(date, 30) : '',
    supplyDate: meta.hasSupply ? date : '',
    enquiryNumber: '',
    poNumber: '',
    poDate: '',
    clientId: '',
    attention: '',
    subject: '',
    scope: '',
    terms: company.defaultTerms,
    notes: '',
    lines: [blankLine()],
    overallDiscountPct: 0,
    status: 'draft',
    invoiceType: 'standard',
    sourceId: '',
    paymentTerms: meta.hasPayment ? 'Due on receipt' : '',
    amountPaid: 0,
    issuedAt: '',
    createdAt: now,
    updatedAt: now,
    dueDate: '',
    supplierId: '',
    deliveryNoteNumber: '',
    deliveryDate: '',
    invoicePeriod: '',
    clientRef: '',
    deliveryTerms: '',
    subjectAr: '',
  }
}
