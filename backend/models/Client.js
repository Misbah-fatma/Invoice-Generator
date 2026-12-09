import mongoose from 'mongoose'

const clientSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    code: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    nameAr: { type: String, default: '' },
    vatNumber: { type: String, default: '' },
    crNumber: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    country: { type: String, default: '' },
    contact: { type: String, default: '' },
    clientType: { type: String, enum: ['business', 'individual'], default: 'business' },
    paymentTermsDays: { type: Number, default: 0 },
    creditLimit: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    category: { type: String, default: '' },
  },
  { versionKey: false },
)

export const Client = mongoose.model('Client', clientSchema)
