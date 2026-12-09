import { present } from '../lib/present.js'
import { Client } from '../models/Client.js'
import { Company } from '../models/Company.js'
import { SalesDocument } from '../models/Document.js'
import { Expense } from '../models/Expense.js'
import { Journal } from '../models/Journal.js'
import { Payment } from '../models/Payment.js'
import { Product } from '../models/Product.js'
import { Settings } from '../models/Settings.js'
import { Supplier } from '../models/Supplier.js'

const collections = [
  ['clients', Client],
  ['products', Product],
  ['suppliers', Supplier],
  ['documents', SalesDocument],
  ['expenses', Expense],
  ['payments', Payment],
  ['journals', Journal],
]

async function replaceRows(Model, rows) {
  const list = Array.isArray(rows) ? rows.filter((row) => row && row.id) : []
  const ids = list.map((row) => row.id)
  for (const row of list) {
    const { id, _id, ...rest } = row
    await Model.findByIdAndUpdate(id, rest, {
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    })
  }
  await Model.deleteMany({ _id: { $nin: ids } })
}

export async function saveWorkspace(body) {
  const { id, _id, savedAt, ...company } = body.company ?? {}
  await Company.findByIdAndUpdate('default', company, {
    upsert: true,
    setDefaultsOnInsert: true,
    runValidators: true,
  })
  await Settings.findByIdAndUpdate(
    'default',
    {
      units: body.units ?? [],
      productCategories: body.productCategories ?? [],
      clientCategories: body.clientCategories ?? [],
      expenseCategories: body.expenseCategories ?? [],
      theme: body.theme === 'dark' ? 'dark' : 'light',
    },
    { upsert: true, setDefaultsOnInsert: true, runValidators: true },
  )
  for (const [key, Model] of collections) {
    await replaceRows(Model, body[key])
  }
}

export async function loadWorkspace() {
  const company = await Company.findById('default')
  if (!company) return null
  const settings = (await Settings.findById('default')) ?? {}
  const loaded = { company: present(company) }
  delete loaded.company.id
  loaded.units = settings.units ?? []
  loaded.productCategories = settings.productCategories ?? []
  loaded.clientCategories = settings.clientCategories ?? []
  loaded.expenseCategories = settings.expenseCategories ?? []
  loaded.theme = settings.theme === 'dark' ? 'dark' : 'light'
  for (const [key, Model] of collections) {
    const rows = await Model.find().lean()
    loaded[key] = rows.map((row) => present(row))
  }
  return loaded
}

export async function importLegacyWorkspace() {
  const existing = await Company.exists({ _id: 'default' })
  if (existing) return
  const legacy = await Company.db.collection('workspaces').findOne({ _id: 'default' })
  if (!legacy?.company || !Array.isArray(legacy.documents) || !Array.isArray(legacy.clients)) return
  await saveWorkspace(legacy)
}
