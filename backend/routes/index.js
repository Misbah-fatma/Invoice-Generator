import { Router } from 'express'
import { getCompany, saveCompany } from '../controllers/company.js'
import { requireAuth } from '../lib/session.js'
import { auth } from './auth.js'
import { resourceController } from '../controllers/resource.js'
import { getSettings, saveSettings } from '../controllers/settings.js'
import { getWorkspace, putWorkspace } from '../controllers/workspace.js'
import { Client } from '../models/Client.js'
import { SalesDocument } from '../models/Document.js'
import { Expense } from '../models/Expense.js'
import { Journal } from '../models/Journal.js'
import { Payment } from '../models/Payment.js'
import { Product } from '../models/Product.js'
import { Supplier } from '../models/Supplier.js'

function mount(router, path, controller) {
  router.get(path, controller.list)
  router.post(path, controller.create)
  router.get(`${path}/:id`, controller.get)
  router.put(`${path}/:id`, controller.update)
  router.delete(`${path}/:id`, controller.remove)
}

function queryFilter(keys) {
  return (req) => {
    const query = {}
    for (const key of keys) {
      if (req.query[key]) query[key] = String(req.query[key])
    }
    return query
  }
}

export const api = Router()

api.get('/health', (_req, res) => {
  res.json({ ok: true })
})

api.use('/auth', auth)
api.use(requireAuth)

api.get('/workspace', getWorkspace)
api.put('/workspace', putWorkspace)

api.get('/company', getCompany)
api.put('/company', saveCompany)

api.get('/settings', getSettings)
api.put('/settings', saveSettings)

mount(api, '/clients', resourceController(Client, { sort: { name: 1 } }))
mount(api, '/products', resourceController(Product, { sort: { name: 1 } }))
mount(api, '/suppliers', resourceController(Supplier, { sort: { name: 1 } }))
mount(
  api,
  '/documents',
  resourceController(SalesDocument, {
    sort: { date: -1, number: -1 },
    filter: queryFilter(['kind', 'status', 'clientId', 'supplierId']),
  }),
)
mount(api, '/expenses', resourceController(Expense, { sort: { date: -1 }, filter: queryFilter(['status', 'category']) }))
mount(
  api,
  '/payments',
  resourceController(Payment, { sort: { date: -1 }, filter: queryFilter(['direction', 'documentId', 'partyId']) }),
)
mount(api, '/journals', resourceController(Journal, { sort: { date: -1 } }))
