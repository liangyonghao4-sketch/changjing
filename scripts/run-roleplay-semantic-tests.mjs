import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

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
const reportPath = path.join(projectRoot, 'docs', '测试标准', 'Roleplay语义测试结果.md')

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
    throw new Error(`${caseId} 缺少可解析的 completed 或 next_state 预期值`)
  }

  return {
    completed_tasks: parseTaskIds(completedMatch[1]),
    partially_completed: partiallyCompletedMatch?.[1] === 'true',
    cannot_progress: cannotProgressMatch?.[1] === 'true',
    next_state: nextStateMatch[1],
  }
}

function parseSemanticCases(markdown) {
  const cases = []

  for (const match of markdown.matchAll(CASE_ROW_PATTERN)) {
    const [, caseId, category, userInput, entitiesJson, intentsJson, decisionText] = match
    let extractedEntities
    let understoodIntent

    try {
      extractedEntities = JSON.parse(entitiesJson)
      understoodIntent = JSON.parse(intentsJson)
    } catch (error) {
      throw new Error(`${caseId} 的 AI 预期输出不是有效 JSON：${error.message}`)
    }

    cases.push({
      case_id: caseId,
      category: category.trim(),
      user_input: userInput,
      expected_ai_output: {
        extracted_entities: extractedEntities,
        understood_intent: understoodIntent,
      },
      expected_state_machine: parseExpectedDecision(decisionText, caseId),
    })
  }

  if (cases.length === 0) {
    throw new Error('未从 Roleplay语义测试集.md 中读取到测试案例')
  }

  return cases
}

function createAnalysisFixture(testCase) {
  const analysis = {
    extracted_entities: testCase.expected_ai_output.extracted_entities,
    understood_intent: testCase.expected_ai_output.understood_intent,
    confidence: 1,
    language_feedback: [],
    technical_status: { status: 'ok' },
  }

  assert.ok(testCase.user_input.trim(), `${testCase.case_id} 必须包含 user_input`)
  assert.equal(
    analysis.extracted_entities !== null
      && typeof analysis.extracted_entities === 'object'
      && !Array.isArray(analysis.extracted_entities),
    true,
    `${testCase.case_id} extracted_entities 必须为对象`,
  )
  assert.equal(Array.isArray(analysis.understood_intent), true, `${testCase.case_id} understood_intent 必须为数组`)
  assert.equal(
    analysis.understood_intent.every((intent) => typeof intent === 'string'),
    true,
    `${testCase.case_id} understood_intent 只能包含字符串`,
  )
  assert.equal(Object.hasOwn(analysis, 'task_completed'), false, 'AI 分析层不得返回任务结果')

  return analysis
}

function submitAnalysis(machine, analysis) {
  return processTaskAnalysis(submitTaskInput(machine), analysis)
}

function successfulAnalysis(entities, intents) {
  return {
    extracted_entities: entities,
    understood_intent: intents,
    confidence: 1,
    language_feedback: [],
    technical_status: { status: 'ok' },
  }
}

function createMachineAtCasePrecondition(roleplayConfig, caseId) {
  let machine = startTaskStateMachine(createTaskStateMachine(roleplayConfig))

  if (caseId.startsWith('T1-') || caseId === 'T2-05') return machine

  if (caseId.startsWith('T2-')) {
    return submitAnalysis(
      machine,
      successfulAnalysis({ people: 1 }, ['provide_people_number']),
    ).machine
  }

  machine = submitAnalysis(
    machine,
    successfulAnalysis(
      { people: 1, seating_preference: 'any' },
      ['provide_people_number', 'request_table', 'state_seating_preference'],
    ),
  ).machine

  if (caseId.startsWith('T3-')) return machine

  return submitAnalysis(
    machine,
    successfulAnalysis({}, ['acknowledge_seating']),
  ).machine
}

function runCase(testCase, roleplayConfig) {
  const analysis = createAnalysisFixture(testCase)
  const machine = createMachineAtCasePrecondition(roleplayConfig, testCase.case_id)
  const decision = submitAnalysis(machine, analysis)
  const actual = {
    completed_tasks: decision.task_completed,
    partially_completed: decision.partially_completed,
    cannot_progress: decision.cannot_progress,
    next_state: decision.next_state,
  }

  assert.deepEqual(actual, testCase.expected_state_machine)
  return actual
}

function escapeTableCell(value) {
  return String(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
}

function createReport(results, sourceCaseCount) {
  const passed = results.filter((result) => result.status === '通过')
  const failed = results.filter((result) => result.status === '失败')
  const rows = results.map((result) => (
    `| \`${result.case_id}\` | ${escapeTableCell(result.category)} | `
    + `\`${escapeTableCell(result.user_input)}\` | ${result.status} | ${escapeTableCell(result.message || '符合预期')} |`
  )).join('\n')

  const failureDetails = failed.length === 0
    ? '无失败案例。'
    : failed.map((result) => `- \`${result.case_id}\`：${result.message}`).join('\n')

  return `# Roleplay 语义自动测试结果

## 1. 测试信息

- 测试数据源：\`docs/测试标准/Roleplay语义测试集.md\`
- 课程规则来源：\`content/restaurant/lesson-01/lesson.json\`
- 状态机实现：\`src/engine/taskStateMachine.js\`
- 执行工具：\`scripts/run-roleplay-semantic-tests.mjs\`
- 数据集案例数：${sourceCaseCount}
- 执行时间：${new Date().toISOString()}

## 2. 执行方式

\`npm run test:roleplay-semantic\`

测试工具从 Markdown 表格读取 \`user_input\`、预期 \`extracted_entities\`、预期 \`understood_intent\` 和预期状态机结果。预期 AI 输出作为独立语义 fixture，经结构校验后交给现有 Task State Machine，状态机逻辑不在测试工具中复制。

## 3. 测试汇总

| 项目 | 数量 |
| --- | ---: |
| 总案例 | ${results.length} |
| 通过 | ${passed.length} |
| 失败 | ${failed.length} |

## 4. 案例结果

| 案例 ID | 类型 | 用户输入 | 结果 | 说明 |
| --- | --- | --- | --- | --- |
${rows}

## 5. 失败详情

${failureDetails}

## 6. 测试边界

- 本测试自动验证“预期 AI 语义输出 → Task State Machine”的确定性匹配。
- 本测试不调用真实 AI API，因此不代表真实模型对自然语言的识别准确率。
- AI 分析 fixture 不包含任务完成字段；任务结果只由 Task State Machine 生成。
- 测试未修改课程规则、状态机逻辑或 \`lesson_result\` 结构。

## 7. 结论

${failed.length === 0
    ? `全部 ${passed.length} 个案例通过，课程配置与当前 Task State Machine 的匹配符合语义测试集预期。`
    : `${failed.length} 个案例未通过，当前结果不满足 Roleplay 语义自动验收要求。`}
`
}

const dataset = readFileSync(datasetPath, 'utf8')
const lesson = JSON.parse(readFileSync(lessonPath, 'utf8'))
const roleplayConfig = lesson?.content?.roleplay

if (!roleplayConfig) throw new Error('lesson.json 缺少 content.roleplay 配置')

const testCases = parseSemanticCases(dataset)
const results = testCases.map((testCase) => {
  try {
    runCase(testCase, roleplayConfig)
    return { ...testCase, status: '通过', message: '' }
  } catch (error) {
    return { ...testCase, status: '失败', message: error.message }
  }
})

writeFileSync(reportPath, createReport(results, testCases.length), 'utf8')

const passedCount = results.filter((result) => result.status === '通过').length
const failedResults = results.filter((result) => result.status === '失败')

console.log(`Roleplay semantic tests: ${passedCount}/${results.length} passed`)
console.log(`Report: ${path.relative(projectRoot, reportPath)}`)

if (failedResults.length > 0) {
  failedResults.forEach((result) => console.error(`${result.case_id}: ${result.message}`))
  process.exitCode = 1
}
