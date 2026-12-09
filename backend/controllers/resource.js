import crypto from 'node:crypto'
import { present, stripId } from '../lib/present.js'

export function resourceController(Model, { sort, filter } = {}) {
  return {
    async list(req, res) {
      const query = filter ? filter(req) : {}
      const rows = await Model.find(query).sort(sort ?? { _id: 1 })
      res.json(rows.map(present))
    },

    async get(req, res) {
      const row = await Model.findById(req.params.id)
      if (!row) {
        res.status(404).json({ error: 'Not found.' })
        return
      }
      res.json(present(row))
    },

    async create(req, res) {
      const { id, rest } = stripId(req.body)
      const row = await Model.create({ ...rest, _id: id || crypto.randomUUID() })
      res.status(201).json(present(row))
    },

    async update(req, res) {
      const { rest } = stripId(req.body)
      const row = await Model.findByIdAndUpdate(req.params.id, rest, {
        new: true,
        runValidators: true,
      })
      if (!row) {
        res.status(404).json({ error: 'Not found.' })
        return
      }
      res.json(present(row))
    },

    async remove(req, res) {
      const row = await Model.findByIdAndDelete(req.params.id)
      if (!row) {
        res.status(404).json({ error: 'Not found.' })
        return
      }
      res.json({ ok: true })
    },
  }
}
