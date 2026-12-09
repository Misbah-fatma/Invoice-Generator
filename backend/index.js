import express from 'express'
import { connectDb } from './config/db.js'
import { api } from './routes/index.js'
import { importLegacyWorkspace } from './services/workspace.js'

await connectDb()
await importLegacyWorkspace()

const app = express()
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
app.listen(port, '127.0.0.1', () => {
  console.log(`API http://127.0.0.1:${port}`)
})
