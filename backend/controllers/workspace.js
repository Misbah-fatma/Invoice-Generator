import { loadWorkspace, saveWorkspace } from '../services/workspace.js'

export async function getWorkspace(_req, res) {
  res.json(await loadWorkspace())
}

export async function putWorkspace(req, res) {
  const body = req.body
  if (!body || typeof body !== 'object' || !body.company || !Array.isArray(body.documents) || !Array.isArray(body.clients)) {
    res.status(400).json({ error: 'Workspace must include company, clients, and documents.' })
    return
  }
  await saveWorkspace(body)
  res.json({ ok: true })
}
