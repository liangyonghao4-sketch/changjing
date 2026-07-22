import fs from 'node:fs/promises'
import { analyzeRoleplayInput } from '../src/engine/roleplayEngine.js'
import {
  createTaskStateMachine,
  processTaskAnalysis,
  startTaskStateMachine,
  submitTaskInput,
} from '../src/engine/taskStateMachine.js'

const cases = [
  {
    lesson: '03',
    turns: [
      ['No onion, please, and extra sauce.', ['task_301', 'task_302']],
      ['Salad instead of fries, please.', ['task_303']],
      ["Yes, that's right.", ['task_304']],
    ],
  },
  {
    lesson: '04',
    turns: [
      ["The dish is wrong and my drink hasn't arrived.", ['task_401', 'task_402']],
      ['Could you replace it?', ['task_403']],
      ['Everything is okay now, thank you.', ['task_404']],
    ],
  },
  {
    lesson: '05',
    turns: [
      ['Could I have the bill? I will pay by card.', ['task_501', 'task_502']],
      ['Done, I tapped my card.', ['task_503']],
      ['Thank you. Have a nice day.', ['task_504']],
    ],
  },
]

for (const testCase of cases) {
  const lesson = JSON.parse(await fs.readFile(
    new URL(`../content/restaurant/lesson-${testCase.lesson}/lesson.json`, import.meta.url),
    'utf8',
  ))
  const roleplay = lesson.content.roleplay
  let machine = startTaskStateMachine(createTaskStateMachine(roleplay))

  for (const [userInput, expectedTasks] of testCase.turns) {
    const state = roleplay.states.find((item) => item.state_id === machine.current_state_id)
    const activeTasks = state.active_tasks.filter((taskId) => machine.task_status[taskId] === 'pending')
    const activeRules = roleplay.task_rules.filter((rule) => activeTasks.includes(rule.task_id))
    const analysis = await analyzeRoleplayInput({
      user_input: userInput,
      current_state: machine.current_state_id,
      active_tasks: activeTasks,
      context: JSON.stringify({
        scenario: roleplay.context,
        active_task_rules: activeRules.map((rule) => ({
          task_id: rule.task_id,
          description: rule.description,
          required_intents: rule.required_intents,
          required_entities: rule.required_entities,
        })),
      }),
    }, {
      mode: 'mock',
      allowedIntents: activeRules.flatMap((rule) => rule.required_intents),
    })
    const output = processTaskAnalysis(submitTaskInput(machine), analysis)
    const actualTasks = [...output.task_completed].sort()
    const expected = [...expectedTasks].sort()

    if (JSON.stringify(actualTasks) !== JSON.stringify(expected)) {
      throw new Error(`Lesson ${testCase.lesson} task mismatch: ${userInput}; analysis=${JSON.stringify(analysis)}; output=${JSON.stringify(actualTasks)}`)
    }
    machine = output.machine
  }

  if (machine.phase !== 'completed') {
    throw new Error(`Lesson ${testCase.lesson} Roleplay did not complete`)
  }

  console.log(`Lesson ${testCase.lesson}: Roleplay mock flow passed`)
}
