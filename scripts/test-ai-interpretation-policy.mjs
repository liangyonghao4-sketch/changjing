import assert from 'node:assert/strict'

import {
  MIN_ACTIONABLE_INTENT_CONFIDENCE,
  applyAiInterpretationPolicy,
} from '../src/services/aiInterpretationPolicy.js'

function request({ userInput = 'Two people.', taskId = 'task_001' } = {}) {
  const rules = {
    task_001: {
      task_id: 'task_001',
      required_intents: ['provide_people_number'],
      required_entities: ['people'],
    },
    task_002: {
      task_id: 'task_002',
      required_intents: ['request_table', 'request_seat'],
      required_entities: [],
    },
  }

  return {
    user_input: userInput,
    current_state: 'state_001',
    active_tasks: [taskId],
    context: JSON.stringify({ active_task_rules: [rules[taskId]] }),
  }
}

function response(overrides = {}) {
  return {
    extracted_entities: { people: 2 },
    understood_intent: ['provide_people_number'],
    confidence: 0.95,
    language_feedback: [],
    technical_status: { status: 'ok', source: 'test', error_code: null },
    ...overrides,
  }
}

const cases = []
function test(name, run) {
  cases.push({ name, run })
}

test('只保留当前激活任务允许的意图和实体', () => {
  const result = applyAiInterpretationPolicy(
    response({ understood_intent: ['provide_people_number', 'request_table'] }),
    request(),
  )
  assert.deepEqual(result.understood_intent, ['provide_people_number'])
  assert.deepEqual(result.extracted_entities, { people: 2 })
})

test('低confidence语义不能进入状态机', () => {
  const result = applyAiInterpretationPolicy(
    response({ confidence: MIN_ACTIONABLE_INTENT_CONFIDENCE - 0.01 }),
    request(),
  )
  assert.deepEqual(result.understood_intent, [])
  assert.deepEqual(result.extracted_entities, {})
})

test('request意图缺少请求对象证据时被过滤', () => {
  const result = applyAiInterpretationPolicy(
    response({
      extracted_entities: {},
      understood_intent: ['request_seat'],
    }),
    request({ userInput: 'Two people, please.', taskId: 'task_002' }),
  )
  assert.deepEqual(result.understood_intent, [])
})

test('request对象的一次拼写错误仍可作为意图证据', () => {
  const result = applyAiInterpretationPolicy(
    response({
      extracted_entities: {},
      understood_intent: ['request_table'],
    }),
    request({ userInput: 'I want a tabel, please.', taskId: 'task_002' }),
  )
  assert.deepEqual(result.understood_intent, ['request_table'])
})

test('不完整输入不能因模型补全而完成任务', () => {
  const result = applyAiInterpretationPolicy(
    response({
      extracted_entities: {},
      understood_intent: ['request_table'],
      language_feedback: [{
        type: 'natural_expression',
        severity: 'minor',
        description: 'The phrase is incomplete.',
      }],
    }),
    request({ userInput: 'Can I have...', taskId: 'task_002' }),
  )
  assert.deepEqual(result.understood_intent, [])
  assert.equal(result.language_feedback.length, 1)
})

test('模型遗漏时为明显不完整输入生成确定性反馈', () => {
  const result = applyAiInterpretationPolicy(
    response({
      extracted_entities: {},
      understood_intent: [],
      language_feedback: [],
    }),
    request({ userInput: 'There are...' }),
  )
  assert.deepEqual(result.understood_intent, [])
  assert.equal(result.language_feedback[0].type, 'natural_expression')
  assert.equal(result.language_feedback[0].severity, 'major')
})

test('跑题说明不生成natural_expression反馈', () => {
  const result = applyAiInterpretationPolicy(
    response({
      extracted_entities: {},
      understood_intent: [],
      language_feedback: [{
        type: 'natural_expression',
        severity: 'minor',
        description: 'This is unrelated to the current restaurant scenario.',
      }],
    }),
    request({ userInput: 'Where is the train station?', taskId: 'task_002' }),
  )
  assert.deepEqual(result.language_feedback, [])
})

test('上下文或简洁度偏好不作为natural_expression问题', () => {
  const result = applyAiInterpretationPolicy(
    response({
      language_feedback: [{
        type: 'natural_expression',
        severity: 'minor',
        description: 'The sentence is natural but could be more concise.',
      }],
    }),
    request(),
  )
  assert.deepEqual(result.language_feedback, [])
})

test('真实不自然表达反馈被保留且不移除意图', () => {
  const result = applyAiInterpretationPolicy(
    response({
      language_feedback: [{
        type: 'natural_expression',
        severity: 'minor',
        description: 'The word order sounds unnatural.',
      }],
    }),
    request(),
  )
  assert.equal(result.language_feedback.length, 1)
  assert.deepEqual(result.understood_intent, ['provide_people_number'])
})

test('文本拼写反馈映射到既有wording类型', () => {
  const result = applyAiInterpretationPolicy(
    response({
      language_feedback: [{
        type: 'spelling',
        severity: 'minor',
        description: 'peple should be people',
      }],
    }),
    request(),
  )
  assert.equal(result.language_feedback[0].type, 'wording')
})

test('文本输入中的pronunciation拼写反馈改为wording', () => {
  const result = applyAiInterpretationPolicy(
    response({
      language_feedback: [{
        type: 'pronunciation',
        severity: 'minor',
        description: "The word 'thank' is misspelled as 'thnak'.",
      }],
    }),
    request(),
  )
  assert.equal(result.language_feedback[0].type, 'wording')
})

test('文本输入中没有拼写证据的pronunciation反馈被删除', () => {
  const result = applyAiInterpretationPolicy(
    response({
      language_feedback: [{
        type: 'pronunciation',
        severity: 'minor',
        description: 'The vowel sound could be clearer.',
      }],
    }),
    request(),
  )
  assert.deepEqual(result.language_feedback, [])
})

test('餐桌请求固定优化为wording且模型遗漏时自动补充', () => {
  const result = applyAiInterpretationPolicy(
    response({
      extracted_entities: {},
      understood_intent: ['request_table'],
      language_feedback: [],
    }),
    request({ userInput: 'Give me one table.', taskId: 'task_002' }),
  )
  assert.equal(result.language_feedback.length, 1)
  assert.equal(result.language_feedback[0].type, 'wording')
  assert.equal(result.language_feedback[0].severity, 'minor')
})

test('normal extra context is not treated as a natural-expression error', () => {
  const result = applyAiInterpretationPolicy(
    response({
      language_feedback: [{
        type: 'natural_expression',
        severity: 'minor',
        description: "The phrase 'my friend will arrive later' is understandable but could be more natural in a restaurant context.",
        suggestion: "Consider saying 'my friend will join later'.",
      }],
    }),
    request({ userInput: 'Two people, and my friend will arrive later.' }),
  )
  assert.deepEqual(result.language_feedback, [])
})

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

console.log(`AI interpretation policy tests: ${cases.length - failures.length}/${cases.length} passed`)
if (failures.length > 0) process.exitCode = 1
