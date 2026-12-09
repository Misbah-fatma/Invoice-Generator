import mongoose from 'mongoose'

const expenseSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    number: { type: String, default: '' },
    date: { type: String, default: '' },
    category: { type: String, default: '' },
    supplierId: { type: String, default: '' },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, default: 0 },
    vatRate: { type: Number, default: 15 },
    status: { type: String, enum: ['draft', 'posted'], default: 'draft' },
  },
  { versionKey: false },
)

export const Expense = mongoose.model('Expense', expenseSchema)
