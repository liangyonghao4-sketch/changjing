import 'dotenv/config'

import { createApp } from './app.js'

const port = Number(process.env.AI_API_PORT || 3001)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('AI_API_PORT must be a valid TCP port')
}

const app = createApp()

app.listen(port, () => {
  console.log(`AI analysis API listening on http://localhost:${port}`)
})
