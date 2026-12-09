import mongoose from 'mongoose'

const lineSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    productId: { type: String, default: '' },
    sku: { type: String, default: '' },
    description: { type: String, default: '' },
    descriptionAr: { type: String, default: '' },
    uom: { type: String, default: 'Pcs' },
    qty: { type: Number, default: 0 },
    unitPrice: { type: Number, default: 0 },
    discountPct: { type: Number, default: 0 },
    vatRate: { type: Number, default: 15 },
  },
  { _id: false },
)

const kinds = ['quotation', 'proforma', 'invoice', 'credit', 'delivery', 'purchase', 'debit']
const statuses = ['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted', 'issued', 'paid', 'partial', 'credited']

const documentSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    kind: { type: String, enum: kinds, required: true, index: true },
    number: { type: String, required: true },
    revision: { type: String, default: '' },
    date: { type: String, default: '' },
    validUntil: { type: String, default: '' },
    supplyDate: { type: String, default: '' },
    enquiryNumber: { type: String, default: '' },
    poNumber: { type: String, default: '' },
    poDate: { type: String, default: '' },
    clientId: { type: String, default: '', index: true },
    attention: { type: String, default: '' },
    subject: { type: String, default: '' },
    scope: { type: String, default: '' },
    terms: { type: String, default: '' },
    notes: { type: String, default: '' },
    lines: { type: [lineSchema], default: [] },
    overallDiscountPct: { type: Number, default: 0 },
    status: { type: String, enum: statuses, default: 'draft', index: true },
    invoiceType: { type: String, enum: ['standard', 'simplified'], default: 'standard' },
    sourceId: { type: String, default: '' },
    paymentTerms: { type: String, default: '' },
    amountPaid: { type: Number, default: 0 },
    issuedAt: { type: String, default: '' },
    createdAt: { type: String, default: '' },
    updatedAt: { type: String, default: '' },
    dueDate: { type: String, default: '' },
    supplierId: { type: String, default: '', index: true },
    deliveryNoteNumber: { type: String, default: '' },
    deliveryDate: { type: String, default: '' },
    invoicePeriod: { type: String, default: '' },
    clientRef: { type: String, default: '' },
    deliveryTerms: { type: String, default: '' },
    subjectAr: { type: String, default: '' },
  },
  { versionKey: false },
)

documentSchema.index({ kind: 1, number: 1 })

export const SalesDocument = mongoose.model('Document', documentSchema)
