import { Settings } from '../models/Settings.js'

function view(settings) {
  return {
    units: settings?.units ?? [],
    productCategories: settings?.productCategories ?? [],
    clientCategories: settings?.clientCategories ?? [],
    expenseCategories: settings?.expenseCategories ?? [],
    theme: settings?.theme === 'dark' ? 'dark' : 'light',
  }
}

export async function getSettings(_req, res) {
  res.json(view(await Settings.findById('default')))
}

export async function saveSettings(req, res) {
  const body = req.body ?? {}
  const settings = await Settings.findByIdAndUpdate(
    'default',
    {
      units: body.units ?? [],
      productCategories: body.productCategories ?? [],
      clientCategories: body.clientCategories ?? [],
      expenseCategories: body.expenseCategories ?? [],
      theme: body.theme === 'dark' ? 'dark' : 'light',
    },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true },
  )
  res.json(view(settings))
}
