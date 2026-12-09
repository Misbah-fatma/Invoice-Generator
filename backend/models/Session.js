import mongoose from 'mongoose'

const sessionSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
)

export const Session = mongoose.model('Session', sessionSchema)
