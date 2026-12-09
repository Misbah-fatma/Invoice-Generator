import mongoose from 'mongoose'

const supplierSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    code: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    nameAr: { type: String, default: '' },
    vatNumber: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    country: { type: String, default: '' },
  },
  { versionKey: false },
)

export const Supplier = mongoose.model('Supplier', supplierSchema)
