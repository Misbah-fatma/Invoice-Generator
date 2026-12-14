import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiUrl } from './api.ts'
import { calcDocument, round2 } from './calc.ts'
import { blankDocument, nextCode, nextNumber } from './factory.ts'
import { addDays, todayISO } from './format.ts'
import { sampleCompany, seed } from './seed.ts'
import type {
  AppState,
  Client,
  Company,
  DocKind,
  DocStatus,
  Expense,
  ManualJournal,
  Payment,
  Product,
  SalesDoc,
  Supplier,
  ThemeMode,
} from './types.ts'
import { issuedCredits, nextBillStatus, nextInvoiceStatus } from './workflow.ts'

const KEY = 'mizan-billing-v2'

type Store = {
  state: AppState
  setTheme: (theme: ThemeMode) => void
  saveCompany: (company: Company) => void
  saveClient: (client: Client) => void
  deleteClient: (id: string) => string | null
  saveProduct: (product: Product) => void
  deleteProduct: (id: string) => void
  saveSupplier: (supplier: Supplier) => void
  deleteSupplier: (id: string) => string | null
  saveExpense: (expense: Expense) => void
  deleteExpense: (id: string) => void
  recordPayment: (payment: Omit<Payment, 'id' | 'number'> & { number?: string }) => Payment | null
  deletePayment: (id: string) => void
  saveJournal: (journal: ManualJournal) => string | null
  deleteJournal: (id: string) => void
  addCategory: (field: CategoryField, name: string) => void
  deleteCategory: (field: CategoryField, name: string) => void
  addUnit: (unit: string) => void
  deleteUnit: (unit: string) => void
  saveDocument: (doc: SalesDoc) => void
  deleteDocument: (id: string) => void
  setStatus: (id: string, status: DocStatus) => void
  setPayment: (id: string, amount: number) => void
  duplicate: (id: string) => SalesDoc | null
  convert: (id: string, to: Extract<DocKind, 'proforma' | 'invoice'>) => SalesDoc | null
  creditFrom: (invoiceId: string) => SalesDoc | null
  resetDemo: () => void
  replaceAll: (next: AppState) => void
  sync: 'loading' | 'saving' | 'saved' | 'offline'
}

type CategoryField = 'productCategories' | 'clientCategories' | 'expenseCategories'

const Ctx = createContext<Store | null>(null)

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY) || localStorage.getItem('mizan-billing-v1')
    if (!raw) return seed()
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (!parsed.company || !Array.isArray(parsed.documents) || !Array.isArray(parsed.clients)) {
      return seed()
    }
    return hydrate(parsed)
  } catch {
    return seed()
  }
}

export function hydrate(raw: Partial<AppState>): AppState {
  const base = sampleCompany()
  const company = { ...base, ...raw.company, logo: raw.company?.logo ?? '' }
  if (company.name === 'Al Noor Technical Services') {
    company.name = 'Invoice Generator'
    company.nameAr = 'مولد الفواتير'
  }
  if (company.accountName === 'Al Noor Technical Services') company.accountName = 'Invoice Generator'
  if (company.email === 'billing@alnoor.example') company.email = 'billing@example.com'
  if (company.website === 'www.alnoor.example') company.website = ''
  return {
    company,
    clients: (raw.clients ?? []).map((client, index) => fillClient(client, index)),
    products: (raw.products ?? []).map(fillProduct),
    suppliers: raw.suppliers ?? [],
    expenses: raw.expenses ?? [],
    payments: raw.payments ?? [],
    journals: raw.journals ?? [],
    units: raw.units?.length ? raw.units : seed().units,
    productCategories: raw.productCategories?.length ? raw.productCategories : seed().productCategories,
    clientCategories: raw.clientCategories?.length ? raw.clientCategories : seed().clientCategories,
    expenseCategories: raw.expenseCategories?.length ? raw.expenseCategories : seed().expenseCategories,
    documents: (raw.documents ?? []).map(fillDoc),
    theme: raw.theme === 'dark' ? 'dark' : 'light',
  }
}

function fillClient(client: Client, index = 0): Client {
  return {
    ...client,
    code: client.code || `CL-${String(index + 1).padStart(4, '0')}`,
    clientType: client.clientType ?? 'business',
    paymentTermsDays: client.paymentTermsDays ?? 0,
    creditLimit: client.creditLimit ?? 0,
    status: client.status ?? 'active',
    category: client.category ?? '',
  }
}

function fillProduct(product: Product): Product {
  return {
    ...product,
    productType: product.productType ?? 'service',
    purchasePrice: product.purchasePrice ?? 0,
    category: product.category ?? '',
    stock: product.stock ?? 0,
  }
}

function fillDoc(doc: SalesDoc): SalesDoc {
  return {
    ...doc,
    dueDate: doc.dueDate ?? '',
    supplierId: doc.supplierId ?? '',
    deliveryNoteNumber: doc.deliveryNoteNumber ?? '',
    deliveryDate: doc.deliveryDate ?? '',
    invoicePeriod: doc.invoicePeriod ?? '',
    clientRef: doc.clientRef ?? '',
    deliveryTerms: doc.deliveryTerms ?? '',
    subjectAr: doc.subjectAr ?? '',
    lines: (doc.lines ?? []).map((line) => ({
      ...line,
      productId: line.productId ?? '',
      sku: line.sku ?? '',
      descriptionAr: line.descriptionAr ?? '',
      discountPct: line.discountPct ?? 0,
      vatRate: line.vatRate ?? 15,
    })),
  }
}

function applyPaid(doc: SalesDoc, amountPaid: number, documents: SalesDoc[]) {
  if (doc.kind === 'invoice') {
    return {
      ...doc,
      amountPaid,
      status: nextInvoiceStatus({ ...doc, amountPaid }, issuedCredits(documents, doc.id)),
      updatedAt: new Date().toISOString(),
    }
  }
  if (doc.kind === 'purchase') {
    return {
      ...doc,
      amountPaid,
      status: nextBillStatus({ ...doc, amountPaid }),
      updatedAt: new Date().toISOString(),
    }
  }
  return doc
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  const [booted, setBooted] = useState(false)
  const [sync, setSync] = useState<Store['sync']>('loading')

  useEffect(() => {
    let cancel = false
    ;(async () => {
      let next = load()
      try {
        const response = await fetch(apiUrl('/api/workspace'), { credentials: 'include' })
        if (response.ok) {
          const data = (await response.json()) as Partial<AppState> | null
          if (data?.company && Array.isArray(data.documents) && Array.isArray(data.clients)) {
            next = hydrate(data)
          }
        }
      } catch {
        /* The browser copy is used until the API is reachable. */
      }
      if (cancel) return
      setState(next)
      setBooted(true)
    })()
    return () => {
      cancel = true
    }
  }, [])

  useEffect(() => {
    if (!booted) return
    document.documentElement.classList.toggle('dark', state.theme === 'dark')
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* Ignore quota errors from a large logo. */
    }
    const timer = setTimeout(() => {
      setSync('saving')
      fetch(apiUrl('/api/workspace'), {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      })
        .then((response) => setSync(response.ok ? 'saved' : 'offline'))
        .catch(() => setSync('offline'))
    }, 400)
    return () => clearTimeout(timer)
  }, [state, booted])

  const api = useMemo<Store>(() => {
    return {
      state,
      setTheme: (theme) => setState((current) => ({ ...current, theme })),
      saveCompany: (company) => setState((current) => ({ ...current, company })),
      saveClient: (client) =>
        setState((current) => ({
          ...current,
          clients: current.clients.some((item) => item.id === client.id)
            ? current.clients.map((item) => (item.id === client.id ? client : item))
            : [client, ...current.clients],
        })),
      deleteClient: (id) => {
        if (state.documents.some((doc) => doc.clientId === id)) {
          return 'This client is used on a document. Reassign those documents first.'
        }
        setState((current) => ({
          ...current,
          clients: current.clients.filter((client) => client.id !== id),
        }))
        return null
      },
      saveProduct: (product) =>
        setState((current) => ({
          ...current,
          products: current.products.some((item) => item.id === product.id)
            ? current.products.map((item) => (item.id === product.id ? product : item))
            : [product, ...current.products],
        })),
      deleteProduct: (id) =>
        setState((current) => ({
          ...current,
          products: current.products.filter((product) => product.id !== id),
        })),
      saveSupplier: (supplier) =>
        setState((current) => ({
          ...current,
          suppliers: current.suppliers.some((item) => item.id === supplier.id)
            ? current.suppliers.map((item) => (item.id === supplier.id ? supplier : item))
            : [supplier, ...current.suppliers],
        })),
      deleteSupplier: (id) => {
        if (state.documents.some((doc) => doc.supplierId === id) || state.expenses.some((item) => item.supplierId === id)) {
          return 'This supplier is used on a document or expense. Reassign those records first.'
        }
        setState((current) => ({
          ...current,
          suppliers: current.suppliers.filter((item) => item.id !== id),
        }))
        return null
      },
      saveExpense: (expense) =>
        setState((current) => ({
          ...current,
          expenses: current.expenses.some((item) => item.id === expense.id)
            ? current.expenses.map((item) => (item.id === expense.id ? expense : item))
            : [expense, ...current.expenses],
        })),
      deleteExpense: (id) =>
        setState((current) => ({
          ...current,
          expenses: current.expenses.filter((item) => item.id !== id),
        })),
      recordPayment: (input) => {
        let result: Payment | null = null
        setState((current) => {
          const doc = current.documents.find((item) => item.id === input.documentId)
          if (!doc || doc.status === 'draft') return current
          const grand = calcDocument(doc).grand
          const room = round2(grand - (doc.amountPaid || 0))
          const amount = round2(Math.min(room, Math.max(0, input.amount)))
          if (amount <= 0) return current
          const prefix = input.direction === 'in' ? 'RCT' : 'SPY'
          const payment: Payment = {
            ...input,
            id: crypto.randomUUID(),
            number: input.number || nextCode(current.payments.map((item) => item.number), prefix),
            amount,
          }
          result = payment
          const amountPaid = round2((doc.amountPaid || 0) + amount)
          return {
            ...current,
            payments: [payment, ...current.payments],
            documents: current.documents.map((item) => (item.id === doc.id ? applyPaid(item, amountPaid, current.documents) : item)),
          }
        })
        return result
      },
      deletePayment: (id) =>
        setState((current) => {
          const payment = current.payments.find((item) => item.id === id)
          if (!payment) return current
          return {
            ...current,
            payments: current.payments.filter((item) => item.id !== id),
            documents: current.documents.map((doc) => {
              if (doc.id !== payment.documentId) return doc
              return applyPaid(doc, round2(Math.max(0, (doc.amountPaid || 0) - payment.amount)), current.documents)
            }),
          }
        }),
      saveJournal: (journal) => {
        const debit = round2(journal.lines.reduce((sum, line) => sum + (Number(line.debit) || 0), 0))
        const credit = round2(journal.lines.reduce((sum, line) => sum + (Number(line.credit) || 0), 0))
        if (journal.lines.length < 2 || debit <= 0 || debit !== credit) {
          return 'A journal needs at least two lines, and debits must equal credits.'
        }
        setState((current) => ({
          ...current,
          journals: current.journals.some((item) => item.id === journal.id)
            ? current.journals.map((item) => (item.id === journal.id ? journal : item))
            : [journal, ...current.journals],
        }))
        return null
      },
      deleteJournal: (id) =>
        setState((current) => ({
          ...current,
          journals: current.journals.filter((item) => item.id !== id),
        })),
      addCategory: (field, name) =>
        setState((current) => {
          const clean = name.trim()
          if (!clean || current[field].some((item) => item.toLowerCase() === clean.toLowerCase())) return current
          return { ...current, [field]: [...current[field], clean] }
        }),
      deleteCategory: (field, name) =>
        setState((current) => ({
          ...current,
          [field]: current[field].filter((item) => item !== name),
        })),
      addUnit: (unit) =>
        setState((current) => {
          const clean = unit.trim()
          if (!clean || current.units.some((item) => item.toLowerCase() === clean.toLowerCase())) {
            return current
          }
          return { ...current, units: [...current.units, clean] }
        }),
      deleteUnit: (unit) =>
        setState((current) => ({
          ...current,
          units: current.units.length <= 1 ? current.units : current.units.filter((item) => item !== unit),
        })),
      saveDocument: (doc) =>
        setState((current) => {
          const next = { ...doc, updatedAt: new Date().toISOString() }
          const exists = current.documents.some((item) => item.id === doc.id)
          return {
            ...current,
            documents: exists
              ? current.documents.map((item) => (item.id === doc.id ? next : item))
              : [next, ...current.documents],
          }
        }),
      deleteDocument: (id) =>
        setState((current) => ({
          ...current,
          documents: current.documents.filter((doc) => doc.id !== id),
        })),
      setStatus: (id, status) =>
        setState((current) => {
          let documents = current.documents.map((doc) => {
            if (doc.id !== id) return doc
            const issuedAt =
              status === 'issued' && !doc.issuedAt ? new Date().toISOString() : doc.issuedAt
            return { ...doc, status, issuedAt, updatedAt: new Date().toISOString() }
          })
          const doc = documents.find((item) => item.id === id)
          if (doc?.kind === 'credit' && doc.sourceId) {
            documents = documents.map((invoice) => {
              if (invoice.id !== doc.sourceId || invoice.kind !== 'invoice') return invoice
              const credits = documents.filter(
                (item) =>
                  item.kind === 'credit' && item.status === 'issued' && item.sourceId === invoice.id,
              )
              return {
                ...invoice,
                status: nextInvoiceStatus(invoice, credits),
                updatedAt: new Date().toISOString(),
              }
            })
          }
          return { ...current, documents }
        }),
      setPayment: (id, amount) =>
        setState((current) => {
          const doc = current.documents.find((item) => item.id === id && item.kind === 'invoice' && item.status !== 'draft')
          if (!doc) return current
          const grand = calcDocument(doc).grand
          const others = current.payments.filter((item) => item.documentId === id && item.id !== `bal-${id}`)
          const otherSum = round2(others.reduce((sum, item) => sum + item.amount, 0))
          const target = round2(Math.min(grand, Math.max(otherSum, amount)))
          const synthetic = round2(target - otherSum)
          const previous = current.payments.find((item) => item.id === `bal-${id}`)
          const payments = current.payments.filter((item) => item.id !== `bal-${id}`)
          if (synthetic > 0) {
            payments.unshift({
              id: `bal-${id}`,
              direction: 'in',
              number: previous?.number || nextCode(current.payments.map((item) => item.number), 'RCT'),
              date: todayISO(),
              partyId: doc.clientId,
              documentId: id,
              method: 'Bank transfer',
              reference: '',
              amount: synthetic,
              notes: 'Recorded on the invoice',
            })
          }
          return {
            ...current,
            payments,
            documents: current.documents.map((item) => (item.id === id ? applyPaid(item, target, current.documents) : item)),
          }
        }),
      duplicate: (id) => {
        let result: SalesDoc | null = null
        setState((current) => {
          const source = current.documents.find((doc) => doc.id === id)
          if (!source) return current
          const now = new Date().toISOString()
          const date = todayISO()
          const copy: SalesDoc = {
            ...source,
            id: crypto.randomUUID(),
            number: nextNumber(current.documents, source.kind),
            status: 'draft',
            date,
            validUntil:
              source.kind === 'quotation' || source.kind === 'proforma' ? addDays(date, 30) : '',
            sourceId: '',
            amountPaid: 0,
            issuedAt: '',
            lines: source.lines.map((item) => ({ ...item, id: crypto.randomUUID() })),
            createdAt: now,
            updatedAt: now,
          }
          result = copy
          return { ...current, documents: [copy, ...current.documents] }
        })
        return result
      },
      convert: (id, to) => {
        let result: SalesDoc | null = null
        setState((current) => {
          const source = current.documents.find((doc) => doc.id === id)
          if (!source) return current
          if (source.kind !== 'quotation' && !(source.kind === 'proforma' && to === 'invoice')) {
            return current
          }
          const existing = current.documents.find((doc) => doc.sourceId === id && doc.kind === to)
          if (existing) {
            result = existing
            return current
          }
          const now = new Date().toISOString()
          const created: SalesDoc = {
            ...blankDocument(to, nextNumber(current.documents, to), current.company),
            clientId: source.clientId,
            attention: source.attention,
            subject: source.subject,
            subjectAr: source.subjectAr,
            scope: to === 'invoice' ? '' : source.scope,
            terms: source.terms,
            enquiryNumber: source.enquiryNumber,
            poNumber: source.poNumber,
            poDate: source.poDate,
            lines: source.lines.map((item) => ({ ...item, id: crypto.randomUUID() })),
            overallDiscountPct: source.overallDiscountPct,
            sourceId: source.id,
            paymentTerms: to === 'invoice' ? source.paymentTerms || 'Due on receipt' : source.paymentTerms,
            createdAt: now,
            updatedAt: now,
          }
          result = created
          return {
            ...current,
            documents: [
              created,
              ...current.documents.map((doc) =>
                doc.id === source.id && to === 'invoice'
                  ? { ...doc, status: 'converted' as const, updatedAt: now }
                  : doc,
              ),
            ],
          }
        })
        return result
      },
      creditFrom: (invoiceId) => {
        let result: SalesDoc | null = null
        setState((current) => {
          const invoice = current.documents.find((doc) => doc.id === invoiceId && doc.kind === 'invoice')
          if (!invoice || invoice.status === 'draft') return current
          const draft = current.documents.find(
            (doc) => doc.kind === 'credit' && doc.sourceId === invoice.id && doc.status === 'draft',
          )
          if (draft) {
            result = draft
            return current
          }
          const now = new Date().toISOString()
          const created: SalesDoc = {
            ...blankDocument('credit', nextNumber(current.documents, 'credit'), current.company),
            clientId: invoice.clientId,
            attention: invoice.attention,
            subject: `Credit for ${invoice.number}`,
            terms: invoice.terms,
            lines: invoice.lines.map((item) => ({ ...item, id: crypto.randomUUID() })),
            overallDiscountPct: invoice.overallDiscountPct,
            invoiceType: invoice.invoiceType,
            sourceId: invoice.id,
            createdAt: now,
            updatedAt: now,
          }
          result = created
          return { ...current, documents: [created, ...current.documents] }
        })
        return result
      },
      resetDemo: () => setState(seed()),
      replaceAll: (next) => setState(hydrate(next)),
      sync,
    }
  }, [state, sync])

  if (!booted) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f7f4] text-sm text-gray-500">
        Loading workspace…
      </div>
    )
  }

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
