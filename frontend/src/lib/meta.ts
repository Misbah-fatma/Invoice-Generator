import type { DocKind, DocStatus } from './types.ts'

export type DocMeta = {
  kind: DocKind
  path: string
  title: string
  singular: string
  subtitle: string
  create: string
  prepare: string
  save: string
  issueLabel: string
  prefix: string
  numberLabel: string
  titleEn: string
  titleAr: string
  subjectLabel: string
  party: 'client' | 'supplier'
  hasValidity: boolean
  hasEnquiry: boolean
  hasRevision: boolean
  hasSubject: boolean
  hasScope: boolean
  hasPo: boolean
  hasSupply: boolean
  hasPayment: boolean
  hasInvoiceType: boolean
  hasSource: boolean
  hasDueDate: boolean
  hasDeliveryFields: boolean
  canIssue: boolean
}

export const DOC_META: Record<DocKind, DocMeta> = {
  quotation: {
    kind: 'quotation',
    path: '/quotations',
    title: 'Quotations',
    singular: 'Quotation',
    subtitle: 'Create, manage and print customer quotations.',
    create: 'Create Quotation',
    prepare: 'Prepare a quotation for your client.',
    save: 'Save Quotation',
    issueLabel: '',
    prefix: 'QTN',
    numberLabel: 'Quotation Number',
    titleEn: 'Quotation',
    titleAr: 'عرض سعر',
    subjectLabel: 'Subject',
    party: 'client',
    hasValidity: true,
    hasEnquiry: true,
    hasRevision: true,
    hasSubject: true,
    hasScope: true,
    hasPo: false,
    hasSupply: false,
    hasPayment: false,
    hasInvoiceType: false,
    hasSource: false,
    hasDueDate: false,
    hasDeliveryFields: false,
    canIssue: false,
  },
  proforma: {
    kind: 'proforma',
    path: '/proforma',
    title: 'Proforma Invoices',
    singular: 'Proforma Invoice',
    subtitle: 'Issue a formal proforma before the tax invoice.',
    create: 'Create Proforma',
    prepare: 'Prepare a proforma invoice for your client.',
    save: 'Save Proforma',
    issueLabel: '',
    prefix: 'PRF',
    numberLabel: 'Proforma Number',
    titleEn: 'Proforma Invoice',
    titleAr: 'فاتورة مبدئية',
    subjectLabel: 'Subject',
    party: 'client',
    hasValidity: true,
    hasEnquiry: true,
    hasRevision: false,
    hasSubject: true,
    hasScope: true,
    hasPo: true,
    hasSupply: false,
    hasPayment: true,
    hasInvoiceType: false,
    hasSource: false,
    hasDueDate: false,
    hasDeliveryFields: false,
    canIssue: false,
  },
  invoice: {
    kind: 'invoice',
    path: '/invoices',
    title: 'E-Invoices',
    singular: 'Tax Invoice',
    subtitle: 'Manage your invoices. The QR code is a local Phase 1 preview and is not submitted to ZATCA.',
    create: 'Add E-Invoice',
    prepare: 'Prepare a tax invoice for your client.',
    save: 'Save Draft Invoice',
    issueLabel: 'Save E-Invoice',
    prefix: 'INV',
    numberLabel: 'Invoice Number',
    titleEn: 'Tax Invoice',
    titleAr: 'فاتورة ضريبية',
    subjectLabel: 'Subject',
    party: 'client',
    hasValidity: false,
    hasEnquiry: false,
    hasRevision: false,
    hasSubject: true,
    hasScope: false,
    hasPo: true,
    hasSupply: true,
    hasPayment: true,
    hasInvoiceType: true,
    hasSource: false,
    hasDueDate: true,
    hasDeliveryFields: true,
    canIssue: true,
  },
  credit: {
    kind: 'credit',
    path: '/credit-notes',
    title: 'Credit Notes',
    singular: 'Credit Note',
    subtitle: 'Manage customer credit notes and invoice adjustments.',
    create: 'Create Credit Note',
    prepare: 'Prepare a credit note against an invoice.',
    save: 'Save Draft',
    issueLabel: 'Issue credit note',
    prefix: 'CRN',
    numberLabel: 'Credit Note Number',
    titleEn: 'Credit Note',
    titleAr: 'إشعار دائن',
    subjectLabel: 'Reason',
    party: 'client',
    hasValidity: false,
    hasEnquiry: false,
    hasRevision: false,
    hasSubject: true,
    hasScope: false,
    hasPo: false,
    hasSupply: true,
    hasPayment: false,
    hasInvoiceType: false,
    hasSource: true,
    hasDueDate: false,
    hasDeliveryFields: false,
    canIssue: true,
  },
  delivery: {
    kind: 'delivery',
    path: '/delivery-notes',
    title: 'Delivery Notes',
    singular: 'Delivery Note',
    subtitle: 'Record goods and services handed to a customer.',
    create: 'Create Delivery Note',
    prepare: 'Prepare a delivery note for your client.',
    save: 'Save draft',
    issueLabel: 'Mark delivered',
    prefix: 'DLN',
    numberLabel: 'Delivery Note Number',
    titleEn: 'Delivery Note',
    titleAr: 'إشعار تسليم',
    subjectLabel: 'Subject',
    party: 'client',
    hasValidity: false,
    hasEnquiry: false,
    hasRevision: false,
    hasSubject: true,
    hasScope: false,
    hasPo: true,
    hasSupply: true,
    hasPayment: false,
    hasInvoiceType: false,
    hasSource: false,
    hasDueDate: false,
    hasDeliveryFields: false,
    canIssue: true,
  },
  purchase: {
    kind: 'purchase',
    path: '/purchase-orders',
    title: 'Purchase Orders',
    singular: 'Purchase Order',
    subtitle: 'Order goods and services from suppliers.',
    create: 'Create Purchase Order',
    prepare: 'Prepare a purchase order for a supplier.',
    save: 'Save draft',
    issueLabel: 'Save purchase order',
    prefix: 'PO',
    numberLabel: 'Purchase Order Number',
    titleEn: 'Purchase Order',
    titleAr: 'أمر شراء',
    subjectLabel: 'Subject',
    party: 'supplier',
    hasValidity: false,
    hasEnquiry: false,
    hasRevision: false,
    hasSubject: true,
    hasScope: false,
    hasPo: false,
    hasSupply: true,
    hasPayment: true,
    hasInvoiceType: false,
    hasSource: false,
    hasDueDate: true,
    hasDeliveryFields: false,
    canIssue: true,
  },
  debit: {
    kind: 'debit',
    path: '/debit-notes',
    title: 'Debit Notes',
    singular: 'Debit Note',
    subtitle: 'Reduce what you owe a supplier against a purchase order.',
    create: 'Create Debit Note',
    prepare: 'Prepare a debit note against a purchase order.',
    save: 'Save draft',
    issueLabel: 'Issue debit note',
    prefix: 'DBN',
    numberLabel: 'Debit Note Number',
    titleEn: 'Debit Note',
    titleAr: 'إشعار مدين',
    subjectLabel: 'Reason',
    party: 'supplier',
    hasValidity: false,
    hasEnquiry: false,
    hasRevision: false,
    hasSubject: true,
    hasScope: false,
    hasPo: false,
    hasSupply: true,
    hasPayment: false,
    hasInvoiceType: false,
    hasSource: true,
    hasDueDate: false,
    hasDeliveryFields: false,
    canIssue: true,
  },
}

export const STATUS_OPTIONS: Record<DocKind, DocStatus[]> = {
  quotation: ['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted'],
  proforma: ['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted'],
  invoice: ['draft', 'issued', 'partial', 'paid', 'credited'],
  credit: ['draft', 'issued'],
  delivery: ['draft', 'issued'],
  purchase: ['draft', 'issued', 'partial', 'paid'],
  debit: ['draft', 'issued'],
}

export function manualStatuses(kind: DocKind, status: DocStatus): DocStatus[] {
  if (kind === 'invoice' || kind === 'credit' || kind === 'purchase' || kind === 'debit') return []
  if (kind === 'delivery') return status === 'issued' ? ['issued'] : ['draft', 'issued']
  if (status === 'converted') return ['converted']
  return ['draft', 'sent', 'accepted', 'rejected', 'expired']
}
