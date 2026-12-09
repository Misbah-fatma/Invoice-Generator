import { present } from '../lib/present.js'
import { Company } from '../models/Company.js'

export async function getCompany(_req, res) {
  const company = await Company.findById('default')
  if (!company) {
    res.json(null)
    return
  }
  const value = present(company)
  delete value.id
  res.json(value)
}

export async function saveCompany(req, res) {
  if (!req.body || typeof req.body !== 'object') {
    res.status(400).json({ error: 'Company details are required.' })
    return
  }
  const { id, _id, ...fields } = req.body
  const company = await Company.findByIdAndUpdate('default', fields, {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
    runValidators: true,
  })
  const value = present(company)
  delete value.id
  res.json(value)
}
