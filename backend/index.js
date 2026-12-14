import express from 'express'
import { connectDb } from './config/db.js'
import { api } from './routes/index.js'
import { importLegacyWorkspace } from './services/workspace.js'

await connectDb()
await importLegacyWorkspace()

const app = express()
app.use((req, res, next) => {
  const origin = req.headers.origin
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
    res.setHeader('Vary', 'Origin')
  }
  if (req.method === 'OPTIONS') {
    res.sendStatus(204)
    return
  }
  next()
})
app.use(express.json({ limit: '12mb' }))
app.use('/api', api)

app.use((error, _req, res, _next) => {
  if (error?.name === 'ValidationError') {
    res.status(400).json({ error: error.message })
    return
  }
  if (error?.code === 11000) {
    res.status(409).json({ error: 'A record with this id already exists.' })
    return
  }
  console.error(error)
  res.status(500).json({ error: 'Database request failed.' })
})

const port = Number(process.env.PORT) || 3001
app.listen(port, () => {
  console.log(`API http://localhost:${port}`)
})
