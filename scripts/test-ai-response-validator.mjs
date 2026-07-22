import assert from 'node:assert/strict'

import {
  AiResponseValidationError,
  validateAiResponse,
} from '../src/services/aiResponseValidator.js'

const allowedIntents = [
  'provide_people_number',
  'request_table',
  'request_seat',
]

function validResponse(overrides = {}) {
  return {
    extracted_entities: { people: 1 },
    understood_intent: ['provide_people_number'],
    confidence: 0.95,
    language_feedback: [],
    technical_status: { status: 'ok', source: 'test', error_code: null },
    ...overrides,
  }
}

const cases = [
  {
    name: '接受完整合法输出',
    run() {
      const result = validateAiResponse(validResponse(), { allowedIntents })
      assert.deepEqual(result.extracted_entities, { people: 1 })
      assert.deepEqual(result.understood_intent, ['provide_people_number'])
    },
  },
  {
    name: '删除越权字段',
    run() {
      const result = validateAiResponse(validResponse({
        task_completed: ['task_001'],
        next_state: 'completed',
        lesson_status: 'fully_completed',
        lesson_result: { lesson_status: 'fully_completed' },
      }), { allowedIntents })

      assert.equal(Object.hasOwn(result, 'task_completed'), false)
      assert.equal(Object.hasOwn(result, 'next_state'), false)
      assert.equal(Object.hasOwn(result, 'lesson_status'), false)
      assert.equal(Object.hasOwn(result, 'lesson_result'), false)
    },
  },
  {
    name: '缺少必需字段时拒绝',
    run() {
      const response = validResponse()
      delete response.language_feedback
      assert.throws(
        () => validateAiResponse(response, { allowedIntents }),
        (error) => error instanceof AiResponseValidationError
          && error.technical_status.error_code === 'MISSING_REQUIRED_FIELDS',
      )
    },
  },
  {
    name: '字段类型错误时拒绝',
    run() {
      assert.throws(
        () => validateAiResponse(validResponse({ extracted_entities: [] }), { allowedIntents }),
        (error) => error instanceof AiResponseValidationError
          && error.technical_status.error_code === 'INVALID_FIELD_TYPE',
      )
    },
  },
  {
    name: '意图数组含非字符串时拒绝',
    run() {
      assert.throws(
        () => validateAiResponse(validResponse({ understood_intent: [123] }), { allowedIntents }),
        AiResponseValidationError,
      )
    },
  },
  {
    name: 'confidence 越界时拒绝',
    run() {
      assert.throws(
        () => validateAiResponse(validResponse({ confidence: 1.2 }), { allowedIntents }),
        (error) => error instanceof AiResponseValidationError
          && error.technical_status.error_code === 'INVALID_CONFIDENCE',
      )
    },
  },
  {
    name: 'unknown intent 被过滤',
    run() {
      const result = validateAiResponse(validResponse({
        understood_intent: ['provide_people_number', 'unknown_intent'],
      }), { allowedIntents })

      assert.deepEqual(result.understood_intent, ['provide_people_number'])
    },
  },
  {
    name: 'AI 技术状态失败时拒绝',
    run() {
      assert.throws(
        () => validateAiResponse(validResponse({
          technical_status: { status: 'error', source: 'real', error_code: 'NETWORK_ERROR' },
        }), { allowedIntents }),
        (error) => error instanceof AiResponseValidationError
          && error.technical_status.error_code === 'NETWORK_ERROR',
      )
    },
  },
  {
    name: '校验失败时不调用状态机',
    run() {
      let stateMachineCalled = false

      try {
        validateAiResponse(validResponse({ confidence: Number.NaN }), { allowedIntents })
        stateMachineCalled = true
      } catch (error) {
        assert.ok(error instanceof AiResponseValidationError)
      }

      assert.equal(stateMachineCalled, false)
    },
  },
]

const failures = []

for (const testCase of cases) {
  try {
    testCase.run()
    console.log(`PASS ${testCase.name}`)
  } catch (error) {
    failures.push({ name: testCase.name, error })
    console.error(`FAIL ${testCase.name}: ${error.message}`)
  }
}

console.log(`AI response validator tests: ${cases.length - failures.length}/${cases.length} passed`)

if (failures.length > 0) process.exitCode = 1
