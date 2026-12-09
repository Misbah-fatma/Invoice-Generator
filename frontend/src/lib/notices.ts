import { dueOn } from './books.ts'
import { addDays, formatDate, money, todayISO } from './format.ts'
import { DOC_META } from './meta.ts'
import type { AppState } from './types.ts'
import { invoiceBalance } from './workflow.ts'

export type Notice = {
  id: string
  title: string
  body: string
  to: string
  tone: 'amber' | 'green' | 'slate'
  at: string
}

export function buildNotices(state: AppState, today = todayISO()): Notice[] {
  const notices: Notice[] = []
  const soon = addDays(today, 7)

  for (const doc of state.documents) {
    const path = `${DOC_META[doc.kind].path}/${doc.id}`
    if (doc.kind === 'invoice' && (doc.status === 'issued' || doc.status === 'partial')) {
      const balance = invoiceBalance(doc, state.documents)
      const due = dueOn(doc, state)
      if (balance > 0 && due < today) {
        notices.push({
          id: `overdue-${doc.id}`,
          title: `${doc.number} is overdue`,
          body: `${money(balance)} was due ${formatDate(due)}.`,
          to: path,
          tone: 'amber',
          at: due,
        })
      } else if (balance > 0 && due <= soon) {
        notices.push({
          id: `due-${doc.id}`,
          title: `${doc.number} is due soon`,
          body: `${money(balance)} is due ${formatDate(due)}.`,
          to: path,
          tone: 'green',
          at: due,
        })
      }
    }
    if ((doc.kind === 'quotation' || doc.kind === 'proforma') && doc.status === 'sent' && doc.validUntil) {
      if (doc.validUntil < today) {
        notices.push({
          id: `expired-${doc.id}`,
          title: `${doc.number} has expired`,
          body: `Validity ended ${formatDate(doc.validUntil)}.`,
          to: path,
          tone: 'amber',
          at: doc.validUntil,
        })
      } else if (doc.validUntil <= soon) {
        notices.push({
          id: `expiring-${doc.id}`,
          title: `${doc.number} expires soon`,
          body: `Valid until ${formatDate(doc.validUntil)}.`,
          to: path,
          tone: 'green',
          at: doc.validUntil,
        })
      }
    }
  }

  const drafts = state.documents
    .filter((doc) => doc.status === 'draft')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4)
  for (const doc of drafts) {
    notices.push({
      id: `draft-${doc.id}`,
      title: `Draft ${doc.number}`,
      body: `${DOC_META[doc.kind].singular} is still a draft.`,
      to: `${DOC_META[doc.kind].path}/${doc.id}`,
      tone: 'slate',
      at: doc.updatedAt,
    })
  }

  return notices
}
