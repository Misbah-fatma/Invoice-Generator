import mongoose from 'mongoose'

const journalLineSchema = new mongoose.Schema(
  {
    account: { type: String, required: true },
    debit: { type: Number, default: 0 },
    credit: { type: Number, default: 0 },
  },
  { _id: false },
)

const journalSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    date: { type: String, default: '' },
    memo: { type: String, default: '' },
    lines: { type: [journalLineSchema], default: [] },
  },
  { versionKey: false },
)

export const Journal = mongoose.model('Journal', journalSchema)
