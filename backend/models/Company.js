import mongoose from 'mongoose'

const companySchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'default' },
    name: { type: String, default: '' },
    nameAr: { type: String, default: '' },
    vatNumber: { type: String, default: '' },
    crNumber: { type: String, default: '' },
    address: { type: String, default: '' },
    addressAr: { type: String, default: '' },
    city: { type: String, default: '' },
    cityAr: { type: String, default: '' },
    country: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    website: { type: String, default: '' },
    bankName: { type: String, default: '' },
    accountName: { type: String, default: '' },
    iban: { type: String, default: '' },
    logo: { type: String, default: '' },
    defaultTerms: { type: String, default: '' },
  },
  { versionKey: false },
)

export const Company = mongoose.model('Company', companySchema)
