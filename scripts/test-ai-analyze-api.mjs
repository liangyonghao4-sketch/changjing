import assert from 'node:assert/strict'

import { createApp } from '../server/app.js'
import { analyzeWithConfiguredProvider } from '../server/services/aiAnalysisService.js'
import {
  analyzeWithDeepSeek,
  createDeepSeekAnalysisRequest,
} from '../server/services/deepseekAnalysisService.js'
import {
  createOpenAiAnalysisRequest,
  analyzeWithOpenAI,
} from '../server/services/openaiAnalysisService.js'

const activeTaskRules = [
  {
    task_id: 'task_001',
    description: '说明用餐人数',
    required_intents: ['provide_people_number'],
    required_entities: ['people'],
  },
  {
    task_id: 'task_002',
    description: '请求餐桌或座位',
    required_intents: ['request_table', 'request_seat'],
    required_entities: [],
  },
]

function validRequest() {
  return {
    user_input: 'A table for two, please.',
    current_state: 'state_001',
    active_tasks: ['task_001', 'task_002'],
    context: JSON.stringify({
      scenario: 'The user enters a restaurant and needs a seat and a menu.',
      active_task_rules: activeTaskRules,
    }),
  }
}

function modelOutput() {
  return {
    extracted_entities: { people: 2 },
    understood_intent: ['provide_people_number', 'request_table'],
    confidence: 0.98,
    language_feedback: [],
  }
}

const cases = []

function test(name, run) {
  cases.push({ name, run })
}

test('Structured Outputs 请求只定义语义字段', () => {
  const { params } = createOpenAiAnalysisRequest(validRequest())
  const properties = params.text.format.schema.properties

  assert.equal(params.text.format.type, 'json_schema')
  assert.equal(params.text.format.strict, true)
  assert.deepEqual(Object.keys(properties), [
    'extracted_entities',
    'understood_intent',
    'confidence',
    'language_feedback',
  ])
  assert.equal(Object.hasOwn(properties, 'task_completed'), false)
  assert.equal(Object.hasOwn(properties, 'next_state'), false)
  assert.equal(Object.hasOwn(properties, 'lesson_status'), false)
  assert.equal(Object.hasOwn(properties, 'lesson_result'), false)
})

test('无实体任务生成合法的空实体 Schema', () => {
  const request = validRequest()
  request.active_tasks = ['task_002']
  request.context = JSON.stringify({
    scenario: 'The user needs a table.',
    active_task_rules: [activeTaskRules[1]],
  })
  const { params } = createOpenAiAnalysisRequest(request)
  const entitySchema = params.text.format.schema.properties.extracted_entities

  assert.deepEqual(entitySchema.properties, {})
  assert.equal(Object.hasOwn(entitySchema, 'required'), false)
})

test('模型适配层返回统一语义结果', async () => {
  let capturedParams
  const client = {
    responses: {
      async create(params) {
        capturedParams = params
        return { output_text: JSON.stringify(modelOutput()) }
      },
    },
  }

  const result = await analyzeWithOpenAI(validRequest(), { client })
  assert.deepEqual(result, modelOutput())
  assert.equal(capturedParams.store, false)
  assert.equal(capturedParams.model, 'gpt-5.4-mini')
})

test('DeepSeek请求使用Chat Completions JSON Output且关闭思考模式', () => {
  const { params } = createDeepSeekAnalysisRequest(validRequest())

  assert.equal(params.model, 'deepseek-v4-flash')
  assert.deepEqual(params.response_format, { type: 'json_object' })
  assert.deepEqual(params.thinking, { type: 'disabled' })
  assert.equal(params.temperature, 0)
  assert.equal(params.messages[0].role, 'system')
  assert.match(params.messages[0].content, /valid JSON object/i)
  assert.match(params.messages[0].content, /Never infer an intent merely because it is an active task/i)
  assert.equal(params.messages[1].role, 'user')
})

test('DeepSeek适配层返回统一语义结果', async () => {
  let capturedParams
  const client = {
    chat: {
      completions: {
        async create(params) {
          capturedParams = params
          return {
            choices: [{ message: { content: JSON.stringify(modelOutput()) } }],
          }
        },
      },
    },
  }

  const result = await analyzeWithDeepSeek(validRequest(), { client })
  assert.deepEqual(result, modelOutput())
  assert.equal(capturedParams.model, 'deepseek-v4-flash')
})

test('GET /api/health 返回 AI 后端可用状态', async () => {
  const app = createApp()
  const server = app.listen(0)

  try {
    const { port } = server.address()
    const response = await fetch(`http://127.0.0.1:${port}/api/health`)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.status, 'ok')
    assert.equal(body.service, 'ai-analysis')
    assert.equal(typeof body.backend.provider, 'string')
    assert.equal(typeof body.backend.configured, 'boolean')
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
})

test('统一供应商入口可以选择DeepSeek且不改变输出接口', async () => {
  const client = {
    chat: {
      completions: {
        async create() {
          return {
            choices: [{ message: { content: JSON.stringify(modelOutput()) } }],
          }
        },
      },
    },
  }

  const result = await analyzeWithConfiguredProvider(validRequest(), {
    provider: 'deepseek',
    deepseek: { client },
  })

  assert.deepEqual(result, modelOutput())
  assert.equal(Object.hasOwn(result, 'task_completed'), false)
  assert.equal(Object.hasOwn(result, 'next_state'), false)
})

test('模型鉴权失败转换为安全错误码', async () => {
  const client = {
    responses: {
      async create() {
        const error = new Error('simulated authentication failure')
        error.status = 401
        throw error
      },
    },
  }

  await assert.rejects(
    () => analyzeWithOpenAI(validRequest(), { client }),
    (error) => error.error_code === 'OPENAI_AUTHENTICATION_ERROR',
  )
})

test('POST /api/ai/analyze 返回统一 AI Service 格式并移除越权字段', async () => {
  const app = createApp({
    async analyze() {
      return {
        ...modelOutput(),
        task_completed: ['task_001'],
        next_state: 'state_002',
        lesson_status: 'fully_completed',
        lesson_result: {},
      }
    },
  })
  const server = app.listen(0)

  try {
    const { port } = server.address()
    const response = await fetch(`http://127.0.0.1:${port}/api/ai/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validRequest()),
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(body.extracted_entities, { people: 2 })
    assert.equal(body.technical_status.status, 'ok')
    assert.equal(Object.hasOwn(body, 'task_completed'), false)
    assert.equal(Object.hasOwn(body, 'next_state'), false)
    assert.equal(Object.hasOwn(body, 'lesson_status'), false)
    assert.equal(Object.hasOwn(body, 'lesson_result'), false)
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
})

test('缺少字段返回 400 且不调用模型', async () => {
  let modelCalled = false
  const app = createApp({
    async analyze() {
      modelCalled = true
      return modelOutput()
    },
  })
  const server = app.listen(0)

  try {
    const { port } = server.address()
    const response = await fetch(`http://127.0.0.1:${port}/api/ai/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_input: 'Hello.' }),
    })
    const body = await response.json()

    assert.equal(response.status, 400)
    assert.equal(body.technical_status.error_code, 'INVALID_REQUEST')
    assert.equal(modelCalled, false)
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
})

test('模型服务失败返回技术异常', async () => {
  const app = createApp({
    async analyze() {
      throw new Error('simulated provider failure')
    },
  })
  const server = app.listen(0)

  try {
    const { port } = server.address()
    const response = await fetch(`http://127.0.0.1:${port}/api/ai/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validRequest()),
    })
    const body = await response.json()

    assert.equal(response.status, 502)
    assert.equal(body.technical_status.status, 'error')
    assert.equal(body.technical_status.error_code, 'MODEL_SERVICE_ERROR')
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
})

test('未配置后端 API Key 时返回 503', async () => {
  const originalApiKey = process.env.OPENAI_API_KEY
  delete process.env.OPENAI_API_KEY
  const app = createApp()
  const server = app.listen(0)

  try {
    const { port } = server.address()
    const response = await fetch(`http://127.0.0.1:${port}/api/ai/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validRequest()),
    })
    const body = await response.json()

    assert.equal(response.status, 503)
    assert.equal(body.technical_status.error_code, 'AI_BACKEND_NOT_CONFIGURED')
  } finally {
    if (originalApiKey === undefined) delete process.env.OPENAI_API_KEY
    else process.env.OPENAI_API_KEY = originalApiKey
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
})

const failures = []

for (const testCase of cases) {
  try {
    await testCase.run()
    console.log(`PASS ${testCase.name}`)
  } catch (error) {
    failures.push({ name: testCase.name, error })
    console.error(`FAIL ${testCase.name}: ${error.message}`)
  }
}

console.log(`AI analyze API tests: ${cases.length - failures.length}/${cases.length} passed`)
if (failures.length > 0) process.exitCode = 1
