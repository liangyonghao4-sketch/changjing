import 'dotenv/config'

import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

import { createApp } from '../server/app.js'
import { getConfiguredAiProvider } from '../server/services/aiAnalysisService.js'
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
const datasetPath = path.join(projectRoot, 'docs', '测试标准', 'Roleplay异常表达测试集.md')
const reportPath = path.join(projectRoot, 'docs', '测试标准', 'Roleplay异常表达测试结果.md')
const lessonPath = path.join(projectRoot, 'content', 'restaurant', 'lesson-01', 'lesson.json')
const ROW_PATTERN = /^\| `(AE-\d{2})` \| `(T[1-4])` \| `([^`]*)` \| `([^`]*)` \| `([^`]*)` \| `([^`]*)` \| (是|否) \|$/gm

function categoryFor(caseId) {
  const number = Number(caseId.slice(3))
  if (number <= 4) return '拼写错误'
  if (number <= 8) return '中文式英语'
  if (number <= 12) return '极短回答'
  if (number <= 16) return '不完整回答'
  if (number <= 20) return '多余信息'
  return '跑题回答'
}

function parseCases(markdown) {
  const cases = [...markdown.matchAll(ROW_PATTERN)].map((match) => ({
    case_id: match[1],
    task_marker: match[2],
    category: categoryFor(match[1]),
    user_input: match[3],
    expected_entities: JSON.parse(match[4]),
    expected_intents: JSON.parse(match[5]),
    expected_completed_tasks: JSON.parse(match[6]),
    expects_feedback: match[7] === '是',
  }))

  if (cases.length !== 24) {
    throw new Error(`应读取24个异常表达案例，实际读取${cases.length}个`)
  }

  return cases
}

function fixtureAnalysis(extractedEntities, understoodIntent) {
  return {
    extracted_entities: extractedEntities,
    understood_intent: understoodIntent,
    confidence: 1,
    language_feedback: [],
    technical_status: { status: 'ok', source: 'fixture', error_code: null },
  }
}

function applyFixture(machine, analysis) {
  return processTaskAnalysis(submitTaskInput(machine), analysis).machine
}

function createMachineAtTask(roleplayConfig, taskMarker) {
  let machine = startTaskStateMachine(createTaskStateMachine(roleplayConfig))
  if (taskMarker === 'T1') return machine

  machine = applyFixture(machine, fixtureAnalysis({ people: 1 }, ['provide_people_number']))
  if (taskMarker === 'T2') return machine

  machine = applyFixture(
    machine,
    fixtureAnalysis({}, ['request_table']),
  )
  if (taskMarker === 'T3') return machine

  return applyFixture(machine, fixtureAnalysis({}, ['acknowledge_seating']))
}

function activeRules(roleplayConfig, machine) {
  const state = roleplayConfig.states.find((item) => item.state_id === machine.current_state_id)
  const activeTaskIds = state.active_tasks.filter((taskId) => machine.task_status[taskId] === 'pending')
  const activeTaskSet = new Set(activeTaskIds)
  return {
    activeTaskIds,
    rules: roleplayConfig.task_rules.filter((rule) => activeTaskSet.has(rule.task_id)),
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

function comparableSemantic(entities, intents) {
  return {
    extracted_entities: entities,
    understood_intent: [...intents].sort(),
  }
}

async function callEndpoint(baseUrl, request) {
  const response = await fetch(`${baseUrl}/api/ai/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  const body = await response.json()
  if (!response.ok) throw new Error(body.technical_status?.error_code || `HTTP_${response.status}`)
  return body
}

function resultSection(result) {
  if (result.error) {
    return `### ${result.case_id} · ${result.category}\n\n- 用户输入：\`${result.user_input}\`\n- 技术错误：\`${result.error}\`\n- 结论：未通过\n`
  }

  return `### ${result.case_id} · ${result.category}\n\n- 用户输入：\`${result.user_input}\`\n- AI实体：\`${JSON.stringify(result.actual_entities)}\`\n- AI意图：\`${JSON.stringify(result.actual_intents)}\`\n- 状态机本次完成：\`${JSON.stringify(result.actual_completed_tasks)}\`\n- language_feedback：\`${JSON.stringify(result.language_feedback)}\`\n- 语义匹配：${result.semantic_match ? '通过' : '未通过'}\n- 任务匹配：${result.task_match ? '通过' : '未通过'}\n- 反馈匹配：${result.feedback_match ? '通过' : '未通过'}\n- 结论：${result.passed ? '通过' : '未通过'}\n`
}

function createReport(results) {
  const passed = results.filter((result) => result.passed)
  const byCategory = [...new Set(results.map((result) => result.category))]
    .map((category) => {
      const categoryResults = results.filter((result) => result.category === category)
      const categoryPassed = categoryResults.filter((result) => result.passed)
      return `| ${category} | ${categoryPassed.length}/${categoryResults.length} |`
    })
    .join('\n')
  const semanticFailures = results.filter((result) => !result.error && !result.semantic_match)
  const taskFailures = results.filter((result) => !result.error && !result.task_match)
  const feedbackFailures = results.filter((result) => !result.error && !result.feedback_match)
  const technicalFailures = results.filter((result) => result.error)

  return `# Restaurant Lesson 1 Roleplay 异常表达测试结果\n\n## 1. 执行信息\n\n- 测试集：\`docs/测试标准/Roleplay异常表达测试集.md\`\n- AI供应商：\`${getConfiguredAiProvider()}\`\n- 执行时间：${new Date().toISOString()}\n- 测试链路：\`/api/ai/analyze → AI Interpretation Policy → aiResponseValidator → Task State Machine\`\n- 案例数：${results.length}\n\n## 2. 汇总\n\n| 指标 | 结果 |\n| --- | ---: |\n| 完整通过 | ${passed.length}/${results.length} |\n| 语义不匹配 | ${semanticFailures.length} |\n| 任务不匹配 | ${taskFailures.length} |\n| language_feedback不匹配 | ${feedbackFailures.length} |\n| 技术失败 | ${technicalFailures.length} |\n\n## 3. 分类结果\n\n| 类型 | 通过 |\n| --- | ---: |\n${byCategory}\n\n## 4. 发现的问题\n\n${[...new Set([...semanticFailures, ...taskFailures, ...feedbackFailures, ...technicalFailures])].length === 0
    ? '未发现异常。'
    : [...new Set([...semanticFailures, ...taskFailures, ...feedbackFailures, ...technicalFailures])]
      .map((result) => `- \`${result.case_id}\`：${result.user_input}`)
      .join('\n')}\n\n## 5. 逐案例结果\n\n${results.map(resultSection).join('\n')}\n`
}

const markdown = readFileSync(datasetPath, 'utf8')
const testCases = parseCases(markdown)
const lesson = JSON.parse(readFileSync(lessonPath, 'utf8'))
const roleplayConfig = lesson.content.roleplay
const app = createApp()
const server = app.listen(0)

try {
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`
  const results = []

  for (const testCase of testCases) {
    const machine = createMachineAtTask(roleplayConfig, testCase.task_marker)
    const { activeTaskIds, rules } = activeRules(roleplayConfig, machine)
    const allowedIntents = rules.flatMap((rule) => rule.required_intents)

    try {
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
      const rawAnalysis = await callEndpoint(baseUrl, request)
      const interpretedAnalysis = applyAiInterpretationPolicy(rawAnalysis, request)
      const analysis = validateAiResponse(interpretedAnalysis, { allowedIntents })
      const decision = processTaskAnalysis(submitTaskInput(machine), analysis)
      const semanticMatch = sameValue(
        comparableSemantic(analysis.extracted_entities, analysis.understood_intent),
        comparableSemantic(testCase.expected_entities, testCase.expected_intents),
      )
      const actualCompletedTasks = [...decision.task_completed].sort()
      const taskMatch = sameValue(
        actualCompletedTasks,
        [...testCase.expected_completed_tasks].sort(),
      )
      const feedbackMatch = (analysis.language_feedback.length > 0) === testCase.expects_feedback

      const result = {
        ...testCase,
        actual_entities: analysis.extracted_entities,
        actual_intents: analysis.understood_intent,
        actual_completed_tasks: actualCompletedTasks,
        language_feedback: analysis.language_feedback,
        semantic_match: semanticMatch,
        task_match: taskMatch,
        feedback_match: feedbackMatch,
        passed: semanticMatch && taskMatch && feedbackMatch,
      }
      results.push(result)
      console.log(`${result.passed ? 'PASS' : 'FAIL'} ${testCase.case_id}`)
    } catch (error) {
      results.push({ ...testCase, error: error.message, passed: false })
      console.error(`FAIL ${testCase.case_id}: ${error.message}`)
    }
  }

  writeFileSync(reportPath, createReport(results), 'utf8')
  const passedCount = results.filter((result) => result.passed).length
  console.log(`Real AI abnormal expression tests: ${passedCount}/${results.length} passed`)
  console.log(`Report: ${path.relative(projectRoot, reportPath)}`)
  if (passedCount !== results.length) process.exitCode = 1
} finally {
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
}
