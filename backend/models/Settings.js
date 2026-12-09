import mongoose from 'mongoose'

const settingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'default' },
    units: { type: [String], default: [] },
    productCategories: { type: [String], default: [] },
    clientCategories: { type: [String], default: [] },
    expenseCategories: { type: [String], default: [] },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
  },
  { versionKey: false },
)

export const Settings = mongoose.model('Settings', settingsSchema)
