import { Router } from 'express'

import {
  ModelServiceError,
  analyzeWithConfiguredProvider,
} from '../services/aiAnalysisService.js'

const REQUIRED_REQUEST_FIELDS = [
  'user_input',
  'current_state',
  'active_tasks',
  'context',
]

export class AiAnalyzeRequestError extends Error {
  constructor(message) {
    super(message)
    this.name = 'AiAnalyzeRequestError'
  }
}

function validateRequestBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AiAnalyzeRequestError('Request body must be a JSON object')
  }

  const missing = REQUIRED_REQUEST_FIELDS.filter((field) => !Object.hasOwn(body, field))
  if (missing.length > 0) {
    throw new AiAnalyzeRequestError(`Missing required fields: ${missing.join(', ')}`)
  }

  if (typeof body.user_input !== 'string' || !body.user_input.trim() || body.user_input.length > 2000) {
    throw new AiAnalyzeRequestError('user_input must be a non-empty string up to 2000 characters')
  }

  if (typeof body.current_state !== 'string' || !body.current_state.trim()) {
    throw new AiAnalyzeRequestError('current_state must be a non-empty string')
  }

  if (!Array.isArray(body.active_tasks)
    || body.active_tasks.length > 20
    || !body.active_tasks.every((taskId) => typeof taskId === 'string' && taskId.trim())) {
    throw new AiAnalyzeRequestError('active_tasks must be an array of task IDs')
  }

  if (typeof body.context !== 'string' || body.context.length > 20000) {
    throw new AiAnalyzeRequestError('context must be a string up to 20000 characters')
  }

  return {
    user_input: body.user_input.trim(),
    current_state: body.current_state,
    active_tasks: [...new Set(body.active_tasks)],
    context: body.context,
  }
}

function errorResponse(errorCode) {
  return {
    extracted_entities: {},
    understood_intent: [],
    confidence: 0,
    language_feedback: [],
    technical_status: {
      status: 'error',
      source: 'real',
      error_code: errorCode,
    },
  }
}

export function createAiAnalyzeRouter({ analyze = analyzeWithConfiguredProvider } = {}) {
  const router = Router()

  router.post('/analyze', async (request, response) => {
    let analysisRequest
    try {
      analysisRequest = validateRequestBody(request.body)
    } catch (error) {
      response.status(400).json(errorResponse('INVALID_REQUEST'))
      return
    }

    try {
      const analysis = await analyze(analysisRequest)
      response.json({
        extracted_entities: analysis.extracted_entities,
        understood_intent: analysis.understood_intent,
        confidence: analysis.confidence,
        language_feedback: analysis.language_feedback,
        technical_status: {
          status: 'ok',
          source: 'real',
          error_code: null,
        },
      })
    } catch (error) {
      const errorCode = error instanceof ModelServiceError
        ? error.error_code
        : 'MODEL_SERVICE_ERROR'
      const status = errorCode === 'AI_BACKEND_NOT_CONFIGURED' ? 503 : 502
      response.status(status).json(errorResponse(errorCode))
    }
  })

  return router
}

export { validateRequestBody }
