import express from 'express'

import { createAiAnalyzeRouter } from './routes/aiAnalyzeRoute.js'
import { getAiBackendReadiness } from './services/aiAnalysisService.js'

export function createApp(options = {}) {
  const app = express()

  app.disable('x-powered-by')
  app.use(express.json({ limit: '32kb' }))
  app.get('/api/health', (request, response) => {
    response.json({
      status: 'ok',
      service: 'ai-analysis',
      backend: getAiBackendReadiness(),
    })
  })
  app.use('/api/ai', createAiAnalyzeRouter(options))

  app.use((error, request, response, next) => {
    if (error instanceof SyntaxError && Object.hasOwn(error, 'body')) {
      response.status(400).json({
        extracted_entities: {},
        understood_intent: [],
        confidence: 0,
        language_feedback: [],
        technical_status: {
          status: 'error',
          source: 'real',
          error_code: 'INVALID_JSON',
        },
      })
      return
    }

    next(error)
  })

  return app
}
