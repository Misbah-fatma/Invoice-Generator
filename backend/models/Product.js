import mongoose from 'mongoose'

const productSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    nameAr: { type: String, default: '' },
    sku: { type: String, default: '', index: true },
    uom: { type: String, default: 'Pcs' },
    price: { type: Number, default: 0 },
    vatRate: { type: Number, default: 15 },
    productType: { type: String, enum: ['product', 'service'], default: 'service' },
    purchasePrice: { type: Number, default: 0 },
    category: { type: String, default: '' },
    stock: { type: Number, default: 0 },
  },
  { versionKey: false },
)

export const Product = mongoose.model('Product', productSchema)
