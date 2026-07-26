import assert from 'node:assert/strict'

import { getLessonAccess } from '../src/data/courseAccess.js'
import {
  RealAiAdapterError,
  analyzeUserInputReal,
} from '../src/services/realAiAdapter.js'
import { getAiBackendReadiness } from '../server/services/aiAnalysisService.js'

const completed = (lesson_id) => ({ lesson_id, lifecycle_status: 'completed' })
const learning = (lesson_id) => ({ lesson_id, lifecycle_status: 'learning' })

assert.equal(getLessonAccess('lesson_0001', []).allowed, true)
assert.equal(getLessonAccess('lesson_0006', []).allowed, false)
assert.equal(getLessonAccess('lesson_0006', [learning('lesson_0006')]).allowed, false)
assert.equal(getLessonAccess('lesson_0006', [completed('lesson_0001')]).allowed, true)
assert.equal(getLessonAccess('lesson_0007', [completed('lesson_0001')]).allowed, false)
assert.equal(getLessonAccess('lesson_0007', [completed('lesson_0006')]).allowed, true)
assert.equal(getLessonAccess('missing_lesson', []).reason, 'unknown_lesson')

const validPayload = {
  extracted_entities: { people: 2 },
  understood_intent: ['provide_people_number'],
  confidence: 0.95,
  language_feedback: [],
  technical_status: { status: 'ok', source: 'real', error_code: null },
}

let requestCount = 0
const retryResult = await analyzeUserInputReal(
  { user_input: 'Two people, please.' },
  {
    endpoint: '/api/ai/analyze',
    retryDelayMs: 0,
    fetchImpl: async () => {
      requestCount += 1
      if (requestCount === 1) {
        return { ok: false, status: 429 }
      }
      return { ok: true, json: async () => validPayload }
    },
  },
)
assert.equal(requestCount, 2)
assert.equal(retryResult.confidence, 0.95)

let invalidRequestCount = 0
await assert.rejects(
  () => analyzeUserInputReal(
    { user_input: 'test' },
    {
      endpoint: '/api/ai/analyze',
      retryDelayMs: 0,
      fetchImpl: async () => {
        invalidRequestCount += 1
        return { ok: true, json: async () => ({ invalid: true }) }
      },
    },
  ),
  (error) => error instanceof RealAiAdapterError
    && error.technical_status.error_code === 'INVALID_RESPONSE',
)
assert.equal(invalidRequestCount, 1)

assert.deepEqual(
  getAiBackendReadiness({ AI_PROVIDER: 'deepseek', DEEPSEEK_API_KEY: 'configured' }),
  { provider: 'deepseek', configured: true, error_code: null },
)
assert.equal(getAiBackendReadiness({ AI_PROVIDER: 'openai' }).configured, false)
assert.equal(
  getAiBackendReadiness({ AI_PROVIDER: 'unsupported' }).error_code,
  'UNSUPPORTED_AI_PROVIDER',
)

console.log('Release hardening: 14/14 checks passed')
