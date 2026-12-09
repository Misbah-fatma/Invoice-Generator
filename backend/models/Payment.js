import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    direction: { type: String, enum: ['in', 'out'], required: true, index: true },
    number: { type: String, default: '' },
    date: { type: String, default: '' },
    partyId: { type: String, default: '', index: true },
    documentId: { type: String, default: '', index: true },
    method: { type: String, default: '' },
    reference: { type: String, default: '' },
    amount: { type: Number, required: true },
    notes: { type: String, default: '' },
  },
  { versionKey: false },
)

export const Payment = mongoose.model('Payment', paymentSchema)
