import { calcDocument, round2 } from './calc.ts'
import { addDays } from './format.ts'
import type { AppState, SalesDoc } from './types.ts'
import { invoiceBalance } from './workflow.ts'

export const CHART = [
  { code: '1100', name: 'Cash and bank', type: 'asset' },
  { code: '1200', name: 'Accounts receivable', type: 'asset' },
  { code: '2100', name: 'Accounts payable', type: 'liability' },
  { code: '2200', name: 'VAT payable', type: 'liability' },
  { code: '3100', name: 'Owner equity', type: 'equity' },
  { code: '4100', name: 'Sales', type: 'income' },
  { code: '5100', name: 'Purchases', type: 'expense' },
  { code: '6100', name: 'Operating expenses', type: 'expense' },
] as const

export type AccountCode = (typeof CHART)[number]['code']

export type LedgerLine = {
  account: AccountCode
  debit: number
  credit: number
  vat?: 'output' | 'input'
}

export type LedgerEntry = {
  id: string
  date: string
  memo: string
  source: string
  lines: LedgerLine[]
}

export type StatementRow = {
  id: string
  date: string
  ref: string
  memo: string
  debit: number
  credit: number
  balance: number
}

function line(account: AccountCode, debit: number, credit: number, vat?: LedgerLine['vat']): LedgerLine | null {
  const d = round2(debit)
  const c = round2(credit)
  if (d === 0 && c === 0) return null
  return { account, debit: d, credit: c, vat }
}

function entry(id: string, date: string, memo: string, source: string, lines: Array<LedgerLine | null>): LedgerEntry | null {
  const kept = lines.filter((item): item is LedgerLine => Boolean(item))
  if (!kept.length) return null
  return { id, date, memo, source, lines: kept }
}

export function dueOn(doc: SalesDoc, state: AppState) {
  if (doc.dueDate) return doc.dueDate
  const client = state.clients.find((item) => item.id === doc.clientId)
  const days = client?.paymentTermsDays || 0
  return days ? addDays(doc.date, days) : doc.date
}

export function salesSnapshot(state: AppState, today: string) {
  const invoices = state.documents.filter((doc) => doc.kind === 'invoice' && doc.status !== 'draft')
  const month = today.slice(0, 7)
  const open = invoices.filter((doc) => doc.status === 'issued' || doc.status === 'partial')
  const outstanding = round2(open.reduce((sum, doc) => sum + invoiceBalance(doc, state.documents), 0))
  const overdue = round2(
    open
      .filter((doc) => dueOn(doc, state) < today && invoiceBalance(doc, state.documents) > 0)
      .reduce((sum, doc) => sum + invoiceBalance(doc, state.documents), 0),
  )
  return {
    totalInvoices: invoices.length,
    invoicesThisMonth: invoices.filter((doc) => doc.date.startsWith(month)).length,
    totalClients: state.clients.length,
    receivables: outstanding,
    outstanding,
    overdue,
  }
}

export function buildLedger(state: AppState): LedgerEntry[] {
  const entries: LedgerEntry[] = []
  const push = (item: LedgerEntry | null) => {
    if (item) entries.push(item)
  }

  for (const doc of state.documents) {
    if (doc.status === 'draft') continue
    const totals = calcDocument(doc)
    if (doc.kind === 'invoice') {
      push(
        entry(doc.id, doc.date, doc.number, 'Sales invoice', [
          line('1200', totals.grand, 0),
          line('4100', 0, totals.taxable),
          line('2200', 0, totals.vat, 'output'),
        ]),
      )
    }
    if (doc.kind === 'credit' && doc.status === 'issued') {
      push(
        entry(doc.id, doc.date, doc.number, 'Credit note', [
          line('4100', totals.taxable, 0),
          line('2200', totals.vat, 0, 'output'),
          line('1200', 0, totals.grand),
        ]),
      )
    }
    if (doc.kind === 'purchase') {
      push(
        entry(doc.id, doc.date, doc.number, 'Purchase order', [
          line('5100', totals.taxable, 0),
          line('2200', totals.vat, 0, 'input'),
          line('2100', 0, totals.grand),
        ]),
      )
    }
    if (doc.kind === 'debit' && doc.status === 'issued') {
      push(
        entry(doc.id, doc.date, doc.number, 'Debit note', [
          line('2100', totals.grand, 0),
          line('5100', 0, totals.taxable),
          line('2200', 0, totals.vat, 'input'),
        ]),
      )
    }
  }

  for (const payment of state.payments) {
    if (payment.direction === 'in') {
      push(
        entry(payment.id, payment.date, payment.number, 'Receipt', [
          line('1100', payment.amount, 0),
          line('1200', 0, payment.amount),
        ]),
      )
    } else {
      push(
        entry(payment.id, payment.date, payment.number, 'Supplier payment', [
          line('2100', payment.amount, 0),
          line('1100', 0, payment.amount),
        ]),
      )
    }
  }

  for (const doc of state.documents) {
    if (doc.kind !== 'invoice' && doc.kind !== 'purchase') continue
    if (doc.status === 'draft') continue
    const recorded = round2(
      state.payments.filter((payment) => payment.documentId === doc.id).reduce((sum, payment) => sum + payment.amount, 0),
    )
    const implied = round2((doc.amountPaid || 0) - recorded)
    if (implied <= 0) continue
    if (doc.kind === 'invoice') {
      push(
        entry(`implied-${doc.id}`, doc.date, doc.number, 'Receipt', [
          line('1100', implied, 0),
          line('1200', 0, implied),
        ]),
      )
    } else {
      push(
        entry(`implied-${doc.id}`, doc.date, doc.number, 'Supplier payment', [
          line('2100', implied, 0),
          line('1100', 0, implied),
        ]),
      )
    }
  }

  for (const expense of state.expenses) {
    if (expense.status !== 'posted') continue
    const vat = round2(expense.amount * (expense.vatRate / 100))
    const gross = round2(expense.amount + vat)
    push(
      entry(expense.id, expense.date, expense.number, expense.category || 'Expense', [
        line('6100', expense.amount, 0),
        line('2200', vat, 0, 'input'),
        line('1100', 0, gross),
      ]),
    )
  }

  for (const journal of state.journals) {
    push(
      entry(
        journal.id,
        journal.date,
        journal.memo || 'Journal',
        'Manual journal',
        journal.lines.map((item) => line(item.account as AccountCode, item.debit, item.credit)),
      ),
    )
  }

  return entries.sort((a, b) => a.date.localeCompare(b.date) || a.memo.localeCompare(b.memo))
}

export function trialBalance(entries: LedgerEntry[]) {
  return CHART.map((account) => {
    const debit = round2(
      entries.reduce(
        (sum, item) => sum + item.lines.filter((row) => row.account === account.code).reduce((inner, row) => inner + row.debit, 0),
        0,
      ),
    )
    const credit = round2(
      entries.reduce(
        (sum, item) => sum + item.lines.filter((row) => row.account === account.code).reduce((inner, row) => inner + row.credit, 0),
        0,
      ),
    )
    const net = round2(debit - credit)
    return {
      ...account,
      debit,
      credit,
      debitBalance: net > 0 ? net : 0,
      creditBalance: net < 0 ? round2(-net) : 0,
    }
  })
}

export function profitAndLoss(entries: LedgerEntry[]) {
  const rows = trialBalance(entries)
  const income = round2(
    rows.filter((row) => row.type === 'income').reduce((sum, row) => sum + row.credit - row.debit, 0),
  )
  const purchases = round2(
    rows.filter((row) => row.code === '5100').reduce((sum, row) => sum + row.debit - row.credit, 0),
  )
  const expenses = round2(
    rows.filter((row) => row.code === '6100').reduce((sum, row) => sum + row.debit - row.credit, 0),
  )
  return {
    income,
    purchases,
    expenses,
    profit: round2(income - purchases - expenses),
  }
}

export function vatSummary(entries: LedgerEntry[]) {
  let output = 0
  let input = 0
  for (const item of entries) {
    for (const row of item.lines) {
      if (row.vat === 'output') output += row.credit - row.debit
      if (row.vat === 'input') input += row.debit - row.credit
    }
  }
  output = round2(output)
  input = round2(input)
  return { output, input, payable: round2(output - input) }
}

function running(rows: Omit<StatementRow, 'balance'>[], sign: 1 | -1) {
  let balance = 0
  return rows
    .sort((a, b) => a.date.localeCompare(b.date) || a.ref.localeCompare(b.ref))
    .map((row) => {
      balance = round2(balance + sign * (row.debit - row.credit))
      return { ...row, balance }
    })
}

export function clientStatement(state: AppState, clientId: string): StatementRow[] {
  const rows: Omit<StatementRow, 'balance'>[] = []
  for (const doc of state.documents) {
    if (doc.clientId !== clientId || doc.status === 'draft') continue
    const grand = calcDocument(doc).grand
    if (doc.kind === 'invoice') {
      rows.push({ id: doc.id, date: doc.date, ref: doc.number, memo: doc.subject || 'Tax invoice', debit: grand, credit: 0 })
    }
    if (doc.kind === 'credit' && doc.status === 'issued') {
      rows.push({ id: doc.id, date: doc.date, ref: doc.number, memo: doc.subject || 'Credit note', debit: 0, credit: grand })
    }
  }
  for (const payment of state.payments) {
    if (payment.direction !== 'in' || payment.partyId !== clientId) continue
    rows.push({
      id: payment.id,
      date: payment.date,
      ref: payment.number,
      memo: payment.notes || payment.method || 'Receipt',
      debit: 0,
      credit: payment.amount,
    })
  }
  return running(rows, 1)
}

export function supplierStatement(state: AppState, supplierId: string): StatementRow[] {
  const rows: Omit<StatementRow, 'balance'>[] = []
  for (const doc of state.documents) {
    if (doc.supplierId !== supplierId || doc.status === 'draft') continue
    const grand = calcDocument(doc).grand
    if (doc.kind === 'purchase') {
      rows.push({ id: doc.id, date: doc.date, ref: doc.number, memo: doc.subject || 'Purchase order', debit: 0, credit: grand })
    }
    if (doc.kind === 'debit' && doc.status === 'issued') {
      rows.push({ id: doc.id, date: doc.date, ref: doc.number, memo: doc.subject || 'Debit note', debit: grand, credit: 0 })
    }
  }
  for (const payment of state.payments) {
    if (payment.direction !== 'out' || payment.partyId !== supplierId) continue
    rows.push({
      id: payment.id,
      date: payment.date,
      ref: payment.number,
      memo: payment.notes || payment.method || 'Payment',
      debit: payment.amount,
      credit: 0,
    })
  }
  return running(rows, -1)
}
