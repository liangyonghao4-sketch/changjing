import 'dotenv/config'

import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

import { createApp } from '../server/app.js'
import { getConfiguredAiProvider } from '../server/services/aiAnalysisService.js'
import { DEFAULT_DEEPSEEK_MODEL } from '../server/services/deepseekAnalysisService.js'
import { DEFAULT_OPENAI_MODEL } from '../server/services/openaiAnalysisService.js'
import { applyAiInterpretationPolicy } from '../src/services/aiInterpretationPolicy.js'
import { validateAiResponse } from '../src/services/aiResponseValidator.js'
import {
  createTaskStateMachine,
  processTaskAnalysis,
  startTaskStateMachine,
  submitTaskInput,
} from '../src/engine/taskStateMachine.js'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDirectory, '..')
const datasetPath = path.join(projectRoot, 'docs', '测试标准', 'Roleplay语义测试集.md')
const lessonPath = path.join(projectRoot, 'content', 'restaurant', 'lesson-01', 'lesson.json')
const reportPath = path.join(projectRoot, 'docs', '测试标准', '真实AI语义验收报告.md')
const LOW_CONFIDENCE_THRESHOLD = 0.7
const CASE_ROW_PATTERN = /^\| `(T[1-4]-\d{2})` \| ([^|]+?) \| `([^`]*)` \| `([^`]*)` \| `([^`]*)` \| (.+) \|$/gm

function parseTaskIds(value) {
  if (!value.trim()) return []
  return value.split(',').map((taskId) => taskId.trim())
}

function parseExpectedDecision(value, caseId) {
  const completedMatch = value.match(/completed=\[([^\]]*)\]/)
  const partiallyCompletedMatch = value.match(/partially_completed=(true|false)/)
  const cannotProgressMatch = value.match(/cannot_progress=(true|false)/)
  const nextStateMatch = value.match(/next_state=([a-z0-9_]+)/)

  if (!completedMatch || !nextStateMatch) {
    throw new Error(`${caseId} 缺少可解析的状态机预期`)
  }

  return {
    completed_tasks: parseTaskIds(completedMatch[1]),
    partially_completed: partiallyCompletedMatch?.[1] === 'true',
    cannot_progress: cannotProgressMatch?.[1] === 'true',
    next_state: nextStateMatch[1],
  }
}

function parseCases(markdown) {
  const cases = []

  for (const match of markdown.matchAll(CASE_ROW_PATTERN)) {
    const [, caseId, category, userInput, entitiesJson, intentsJson, decisionText] = match
    cases.push({
      case_id: caseId,
      category: category.trim(),
      user_input: userInput,
      expected_ai_output: {
        extracted_entities: JSON.parse(entitiesJson),
        understood_intent: JSON.parse(intentsJson),
      },
      expected_state_machine: parseExpectedDecision(decisionText, caseId),
    })
  }

  if (cases.length !== 20) {
    throw new Error(`应读取20个语义案例，实际读取${cases.length}个`)
  }

  return cases
}

function fixtureAnalysis(entities, intents) {
  return {
    extracted_entities: entities,
    understood_intent: intents,
    confidence: 1,
    language_feedback: [],
    technical_status: { status: 'ok', source: 'fixture', error_code: null },
  }
}

function submitAnalysis(machine, analysis) {
  return processTaskAnalysis(submitTaskInput(machine), analysis)
}

function createMachineAtPrecondition(roleplayConfig, caseId) {
  let machine = startTaskStateMachine(createTaskStateMachine(roleplayConfig))

  if (caseId.startsWith('T1-') || caseId === 'T2-05') return machine

  if (caseId.startsWith('T2-')) {
    return submitAnalysis(
      machine,
      fixtureAnalysis({ people: 1 }, ['provide_people_number']),
    ).machine
  }

  machine = submitAnalysis(
    machine,
    fixtureAnalysis(
      { people: 1, seating_preference: 'any' },
      ['provide_people_number', 'request_table', 'state_seating_preference'],
    ),
  ).machine

  if (caseId.startsWith('T3-')) return machine

  return submitAnalysis(
    machine,
    fixtureAnalysis({}, ['acknowledge_seating']),
  ).machine
}

function getActiveRules(roleplayConfig, machine) {
  const state = roleplayConfig.states.find((item) => item.state_id === machine.current_state_id)
  const activeTaskIds = state.active_tasks.filter((taskId) => machine.task_status[taskId] === 'pending')
  const activeTaskSet = new Set(activeTaskIds)
  const rules = roleplayConfig.task_rules.filter((rule) => activeTaskSet.has(rule.task_id))

  return { activeTaskIds, rules }
}

function effectiveExpectedAiOutput(expected, rules) {
  const allowedIntents = new Set(rules.flatMap((rule) => rule.required_intents))
  const allowedEntities = new Set(rules.flatMap((rule) => rule.required_entities))

  return {
    extracted_entities: Object.fromEntries(
      Object.entries(expected.extracted_entities).filter(([name]) => allowedEntities.has(name)),
    ),
    understood_intent: expected.understood_intent.filter((intent) => allowedIntents.has(intent)),
  }
}

function normalizeDecision(decision) {
  return {
    completed_tasks: decision.task_completed,
    partially_completed: decision.partially_completed,
    cannot_progress: decision.cannot_progress,
    next_state: decision.next_state,
  }
}

function sameValue(actual, expected) {
  try {
    assert.deepEqual(actual, expected)
    return true
  } catch {
    return false
  }
}

function comparableAiOutput(output) {
  return {
    extracted_entities: output.extracted_entities,
    understood_intent: [...output.understood_intent].sort(),
  }
}

function comparableDecision(decision) {
  return {
    ...decision,
    completed_tasks: [...decision.completed_tasks].sort(),
  }
}

function isGlobalTechnicalFailure(errorCode) {
  return [
    'AI_BACKEND_NOT_CONFIGURED',
    'OPENAI_AUTHENTICATION_ERROR',
    'OPENAI_PERMISSION_DENIED',
    'OPENAI_MODEL_NOT_FOUND',
    'OPENAI_RATE_LIMITED',
    'OPENAI_CONNECTION_ERROR',
    'OPENAI_INVALID_REQUEST',
    'OPENAI_REQUEST_FAILED',
    'DEEPSEEK_AUTHENTICATION_ERROR',
    'DEEPSEEK_PERMISSION_DENIED',
    'DEEPSEEK_MODEL_NOT_FOUND',
    'DEEPSEEK_RATE_LIMITED',
    'DEEPSEEK_CONNECTION_ERROR',
    'DEEPSEEK_INVALID_REQUEST',
    'DEEPSEEK_REQUEST_FAILED',
  ].includes(errorCode)
}

function percentage(value, total) {
  if (total === 0) return '不适用'
  return `${((value / total) * 100).toFixed(1)}%`
}

function json(value) {
  return JSON.stringify(value)
}

function createBlockedReport(caseCount, provider, requiredVariable) {
  return `# 真实 AI 语义验收报告

## 验收状态

**未执行：缺少后端 API 凭据。**

- 计划案例数：${caseCount}
- 测试接口：\`POST /api/ai/analyze\`
- 当前供应商：\`${provider}\`
- 阻断原因：当前后端环境未配置 \`${requiredVariable}\`。
- 数据真实性：未调用真实模型，未生成或伪造准确率数据。

## 恢复方式

1. 复制项目根目录 \`.env.example\` 为 \`.env\`。
2. 在后端环境填写 \`${requiredVariable}\`，不要使用 \`VITE_\` 前缀。
3. 运行 \`npm run test:ai-real\`。

运行器会启动本地真实 \`/api/ai/analyze\` HTTP端点，顺序执行20个案例，并覆盖本报告。
`
}

function caseSection(result) {
  if (result.error) {
    return `### ${result.case_id} · ${result.category}

- 用户输入：\`${result.user_input}\`
- API结果：失败
- 技术错误：\`${result.error}\`
- 案例结论：未通过
`
  }

  return `### ${result.case_id} · ${result.category}

- 用户输入：\`${result.user_input}\`
- 权限过滤后的AI预期：\`${json(result.effective_expected_ai)}\`
- AI实际 \`extracted_entities\`：\`${json(result.actual_ai.extracted_entities)}\`
- AI实际 \`understood_intent\`：\`${json(result.actual_ai.understood_intent)}\`
- AI实际 \`confidence\`：\`${result.actual_ai.confidence}\`
- AI实际 \`language_feedback\`：\`${json(result.actual_ai.language_feedback)}\`
- 状态机预期：\`${json(result.expected_state_machine)}\`
- 状态机实际：\`${json(result.actual_state_machine)}\`
- AI语义匹配：${result.ai_match ? '通过' : '未通过'}
- 状态机匹配：${result.state_match ? '通过' : '未通过'}
- 案例结论：${result.passed ? '通过' : '未通过'}
`
}

function createCompletedReport(results, provider, model) {
  const successfulCalls = results.filter((result) => !result.error)
  const passed = results.filter((result) => result.passed)
  const stateMatches = results.filter((result) => result.state_match)
  const multiTaskCases = results.filter((result) => result.category === '多任务同时完成')
  const multiTaskMatches = multiTaskCases.filter((result) => result.state_match)
  const misunderstandings = results.filter((result) => !result.error && !result.state_match)
  const lowConfidence = successfulCalls.filter(
    (result) => result.actual_ai.confidence < LOW_CONFIDENCE_THRESHOLD,
  )
  const technicalFailures = results.filter((result) => result.error)
  const rawAiMismatches = results.filter((result) => !result.error && !result.ai_match)

  return `# 真实 AI 语义验收报告

## 1. 测试信息

- 测试接口：\`POST /api/ai/analyze\`
- AI供应商：\`${provider}\`
- 测试模型：\`${model}\`
- 测试数据：\`docs/测试标准/Roleplay语义测试集.md\`
- 执行时间：${new Date().toISOString()}
- 案例总数：${results.length}
- 低置信度观察阈值：\`confidence < ${LOW_CONFIDENCE_THRESHOLD}\`（仅用于测试统计，不改变产品判断）

## 2. 汇总结果

| 指标 | 结果 |
| --- | ---: |
| 完整通过案例 | ${passed.length}/${results.length} |
| 任务识别准确率 | ${stateMatches.length}/${results.length}（${percentage(stateMatches.length, results.length)}） |
| 多任务识别准确率 | ${multiTaskMatches.length}/${multiTaskCases.length}（${percentage(multiTaskMatches.length, multiTaskCases.length)}） |
| AI语义字段不匹配 | ${rawAiMismatches.length} |
| 错误理解案例 | ${misunderstandings.length} |
| 低confidence案例 | ${lowConfidence.length} |
| 技术失败 | ${technicalFailures.length} |

“任务识别准确率”以状态机实际结果是否与测试集预期一致计算；“AI语义字段不匹配”比较经过当前任务权限过滤后的预期实体和意图。语言反馈与置信度只记录，不直接改变任务结果。

## 3. 错误理解案例

${misunderstandings.length > 0
    ? misunderstandings.map((result) => `- \`${result.case_id}\`：${result.user_input}`).join('\n')
    : '无。'}

## 4. 低confidence案例

${lowConfidence.length > 0
    ? lowConfidence.map((result) => `- \`${result.case_id}\`：${result.actual_ai.confidence} · ${result.user_input}`).join('\n')
    : '无。'}

## 5. 逐案例记录

${results.map(caseSection).join('\n')}

## 6. 结论

${passed.length === results.length
    ? '全部真实AI语义案例通过。'
    : `共有${results.length - passed.length}个案例未通过，需要基于本报告检查模型语义输出或提示约束；本次未修改课程规则、Task State Machine或lesson_result。`}
`
}

async function callRealEndpoint(baseUrl, request) {
  const response = await fetch(`${baseUrl}/api/ai/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  const body = await response.json()

  if (!response.ok) {
    throw new Error(body.technical_status?.error_code || `HTTP_${response.status}`)
  }

  return body
}

const markdown = readFileSync(datasetPath, 'utf8')
const lesson = JSON.parse(readFileSync(lessonPath, 'utf8'))
const roleplayConfig = lesson.content.roleplay
const testCases = parseCases(markdown)
const provider = getConfiguredAiProvider()
const providerConfiguration = provider === 'deepseek'
  ? {
      hasKey: Boolean(process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY),
      requiredVariable: 'DEEPSEEK_API_KEY',
      model: process.env.DEEPSEEK_MODEL || DEFAULT_DEEPSEEK_MODEL,
    }
  : {
      hasKey: Boolean(process.env.OPENAI_API_KEY),
      requiredVariable: 'OPENAI_API_KEY',
      model: process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL,
    }

if (!providerConfiguration.hasKey) {
  writeFileSync(
    reportPath,
    createBlockedReport(testCases.length, provider, providerConfiguration.requiredVariable),
    'utf8',
  )
  console.error(`Real AI acceptance blocked: ${providerConfiguration.requiredVariable} is not configured`)
  console.log(`Report: ${path.relative(projectRoot, reportPath)}`)
  process.exitCode = 2
} else {
  const app = createApp()
  const server = app.listen(0)

  try {
    const { port } = server.address()
    const baseUrl = `http://127.0.0.1:${port}`
    const results = []

    for (let caseIndex = 0; caseIndex < testCases.length; caseIndex += 1) {
      const testCase = testCases[caseIndex]
      const machine = createMachineAtPrecondition(roleplayConfig, testCase.case_id)
      const { activeTaskIds, rules } = getActiveRules(roleplayConfig, machine)
      const allowedIntents = rules.flatMap((rule) => rule.required_intents)
      const effectiveExpected = effectiveExpectedAiOutput(testCase.expected_ai_output, rules)
      const request = {
        user_input: testCase.user_input,
        current_state: machine.current_state_id,
        active_tasks: activeTaskIds,
        context: JSON.stringify({
          scenario: roleplayConfig.context,
          active_task_rules: rules.map((rule) => ({
            task_id: rule.task_id,
            description: rule.description,
            required_intents: rule.required_intents,
            required_entities: rule.required_entities,
          })),
        }),
      }

      try {
        const rawAnalysis = await callRealEndpoint(baseUrl, request)
        const interpretedAnalysis = applyAiInterpretationPolicy(rawAnalysis, request)
        const analysis = validateAiResponse(interpretedAnalysis, { allowedIntents })
        const decision = submitAnalysis(machine, analysis)
        const actualDecision = normalizeDecision(decision)
        const actualAi = {
          extracted_entities: analysis.extracted_entities,
          understood_intent: analysis.understood_intent,
          confidence: analysis.confidence,
          language_feedback: analysis.language_feedback,
        }
        const aiMatch = sameValue(
          comparableAiOutput({
            extracted_entities: actualAi.extracted_entities,
            understood_intent: actualAi.understood_intent,
          }),
          comparableAiOutput(effectiveExpected),
        )
        const stateMatch = sameValue(
          comparableDecision(actualDecision),
          comparableDecision(testCase.expected_state_machine),
        )

        results.push({
          ...testCase,
          effective_expected_ai: effectiveExpected,
          actual_ai: actualAi,
          actual_state_machine: actualDecision,
          ai_match: aiMatch,
          state_match: stateMatch,
          passed: aiMatch && stateMatch,
        })
        console.log(`${aiMatch && stateMatch ? 'PASS' : 'FAIL'} ${testCase.case_id}`)
      } catch (error) {
        results.push({ ...testCase, error: error.message, passed: false, state_match: false })
        console.error(`FAIL ${testCase.case_id}: ${error.message}`)

        if (isGlobalTechnicalFailure(error.message)) {
          testCases.slice(caseIndex + 1).forEach((remainingCase) => {
            results.push({
              ...remainingCase,
              error: `NOT_RUN_AFTER_${error.message}`,
              passed: false,
              state_match: false,
            })
          })
          break
        }
      }
    }

    writeFileSync(
      reportPath,
      createCompletedReport(results, provider, providerConfiguration.model),
      'utf8',
    )

    const passedCount = results.filter((result) => result.passed).length
    console.log(`Real AI semantic acceptance: ${passedCount}/${results.length} passed`)
    console.log(`Report: ${path.relative(projectRoot, reportPath)}`)
    if (passedCount !== results.length) process.exitCode = 1
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
}
