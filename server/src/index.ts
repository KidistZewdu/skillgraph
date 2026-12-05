import path from 'node:path'
import { createApp } from './app.js'
import { openDatabase, resolveDbPath } from './db/connection.js'

const PORT = Number(process.env.PORT ?? 3001)

const dbPath = resolveDbPath()
const db = openDatabase(dbPath)
const app = createApp(db)

app.listen(PORT, () => {
  console.log(`SkillGraph API listening on http://localhost:${PORT}`)
  console.log(`SQLite database: ${dbPath === ':memory:' ? ':memory:' : path.resolve(dbPath)}`)
  console.log('Accounts and rule-based résumé import enabled')
})

process.on('SIGINT', () => {
  db.close()
  process.exit(0)
})
