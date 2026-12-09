export type DocKind =
  | 'quotation'
  | 'proforma'
  | 'invoice'
  | 'credit'
  | 'delivery'
  | 'purchase'
  | 'debit'

export type DocStatus =
  | 'draft'
  | 'sent'
  | 'accepted'
  | 'rejected'
  | 'expired'
  | 'converted'
  | 'issued'
  | 'paid'
  | 'partial'
  | 'credited'

export type InvoiceType = 'standard' | 'simplified'

export type Line = {
  id: string
  productId: string
  sku: string
  description: string
  descriptionAr: string
  uom: string
  qty: number
  unitPrice: number
  discountPct: number
  vatRate: number
}

export type SalesDoc = {
  id: string
  kind: DocKind
  number: string
  revision: string
  date: string
  validUntil: string
  supplyDate: string
  enquiryNumber: string
  poNumber: string
  poDate: string
  clientId: string
  attention: string
  subject: string
  scope: string
  terms: string
  notes: string
  lines: Line[]
  overallDiscountPct: number
  status: DocStatus
  invoiceType: InvoiceType
  sourceId: string
  paymentTerms: string
  amountPaid: number
  issuedAt: string
  createdAt: string
  updatedAt: string
  dueDate: string
  supplierId: string
  deliveryNoteNumber: string
  deliveryDate: string
  invoicePeriod: string
  clientRef: string
  deliveryTerms: string
  subjectAr: string
}

export type Client = {
  id: string
  name: string
  nameAr: string
  vatNumber: string
  crNumber: string
  email: string
  phone: string
  address: string
  city: string
  country: string
  contact: string
  code: string
  clientType: 'business' | 'individual'
  paymentTermsDays: number
  creditLimit: number
  status: 'active' | 'inactive'
  category: string
}

export type Product = {
  name: string
  nameAr: string
  sku: string
  uom: string
  price: number
  vatRate: number
  id: string
  productType: 'product' | 'service'
  purchasePrice: number
  category: string
  stock: number
}

export type Company = {
  name: string
  nameAr: string
  vatNumber: string
  crNumber: string
  address: string
  addressAr: string
  city: string
  cityAr: string
  country: string
  phone: string
  email: string
  website: string
  bankName: string
  accountName: string
  iban: string
  logo: string
  defaultTerms: string
}

export type ThemeMode = 'light' | 'dark'

export type Supplier = {
  id: string
  code: string
  name: string
  nameAr: string
  vatNumber: string
  phone: string
  email: string
  address: string
  city: string
  country: string
}

export type Expense = {
  id: string
  number: string
  date: string
  category: string
  supplierId: string
  description: string
  amount: number
  vatRate: number
  status: 'draft' | 'posted'
}

export type Payment = {
  id: string
  direction: 'in' | 'out'
  number: string
  date: string
  partyId: string
  documentId: string
  method: string
  reference: string
  amount: number
  notes: string
}

export type ManualJournal = {
  id: string
  date: string
  memo: string
  lines: { account: string; debit: number; credit: number }[]
}

export type AppState = {
  company: Company
  clients: Client[]
  products: Product[]
  suppliers: Supplier[]
  expenses: Expense[]
  payments: Payment[]
  journals: ManualJournal[]
  units: string[]
  productCategories: string[]
  clientCategories: string[]
  expenseCategories: string[]
  documents: SalesDoc[]
  theme: ThemeMode
}
