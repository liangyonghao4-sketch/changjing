import 'dotenv/config'

import { analyzeWithConfiguredProvider } from '../server/services/aiAnalysisService.js'

function sanitize(value) {
  if (typeof value !== 'string') return value ?? null
  return value
    .replace(/sk-[A-Za-z0-9_-]+/g, '[REDACTED_API_KEY]')
    .slice(0, 500)
}

const request = {
  user_input: 'Two people, please.',
  current_state: 'state_001',
  active_tasks: ['task_001', 'task_002'],
  context: JSON.stringify({
    scenario: 'The user enters a restaurant and needs a seat and a menu.',
    active_task_rules: [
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
    ],
  }),
}

try {
  const result = await analyzeWithConfiguredProvider(request)
  console.log(JSON.stringify({ status: 'ok', result }))
} catch (error) {
  const cause = error.cause
  console.log(JSON.stringify({
    status: 'error',
    name: error.name,
    error_code: error.error_code,
    message: sanitize(error.message),
    cause: cause ? {
      name: cause.name,
      status: cause.status ?? null,
      code: cause.code ?? null,
      type: cause.type ?? null,
      message: sanitize(cause.message),
    } : null,
  }, null, 2))
  process.exitCode = 1
}
