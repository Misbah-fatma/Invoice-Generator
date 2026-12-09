import { balanceDue, calcDocument, round2 } from './calc.ts'
import type { DocStatus, SalesDoc } from './types.ts'

export function isEditable(doc: SalesDoc) {
  if (
    doc.kind === 'invoice' ||
    doc.kind === 'credit' ||
    doc.kind === 'purchase' ||
    doc.kind === 'debit' ||
    doc.kind === 'delivery'
  ) {
    return doc.status === 'draft'
  }
  return doc.status !== 'converted'
}

export function isDeletable(doc: SalesDoc) {
  return doc.status === 'draft' || doc.status === 'rejected'
}

export function issuedCredits(docs: SalesDoc[], invoiceId: string) {
  return docs.filter(
    (doc) => doc.kind === 'credit' && doc.status === 'issued' && doc.sourceId === invoiceId,
  )
}

export function nextBillStatus(doc: SalesDoc): DocStatus {
  if (doc.status === 'draft') return 'draft'
  const grand = calcDocument(doc).grand
  const due = round2(grand - (doc.amountPaid || 0))
  if (due <= 0) return 'paid'
  if ((doc.amountPaid || 0) > 0) return 'partial'
  return 'issued'
}

export function nextInvoiceStatus(invoice: SalesDoc, credits: SalesDoc[]): DocStatus {
  if (invoice.status === 'draft') return 'draft'
  const grand = calcDocument(invoice).grand
  const creditSum = credits.reduce((sum, credit) => sum + calcDocument(credit).grand, 0)
  const due = round2(grand - (invoice.amountPaid || 0) - creditSum)
  if (creditSum > 0 && due <= 0) return 'credited'
  if (due <= 0) return 'paid'
  if ((invoice.amountPaid || 0) > 0 || creditSum > 0) return 'partial'
  return 'issued'
}

export function invoiceBalance(invoice: SalesDoc, docs: SalesDoc[]) {
  return balanceDue(invoice, issuedCredits(docs, invoice.id))
}
