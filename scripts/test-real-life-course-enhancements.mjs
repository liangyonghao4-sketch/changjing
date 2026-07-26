import assert from 'node:assert/strict'
import fs from 'node:fs'

import { createLessonSessionContext } from '../src/engine/lessonSessionContext.js'
import { initializeLearningFlow } from '../src/engine/learningFlowEngine.js'
import { detectCommunicationStrategy } from '../src/services/communicationStrategies.js'
import { getLessonAttempt } from '../src/services/lessonResultStorage.js'

const lesson = JSON.parse(
  fs.readFileSync('content/restaurant/lesson-01/lesson.json', 'utf8'),
)

function createMemoryStorage() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}

const firstContext = createLessonSessionContext({
  lesson,
  previousAttempts: [],
  random: () => 0,
})
assert.equal(firstContext.hint_level, 'full')
assert.equal(firstContext.scenario_variables.party_size.value, 1)
assert.equal(firstContext.scenario_variables.seating_preference.value, 'any')
assert.deepEqual(firstContext.scenario_brief_zh, ['你独自用餐', '普通座位即可'])

const repeatedContext = createLessonSessionContext({
  lesson,
  previousAttempts: [{ lesson_id: lesson.lesson_id, lifecycle_status: 'completed' }],
  random: () => 0.999,
})
assert.equal(repeatedContext.hint_level, 'reduced')
assert.equal(repeatedContext.scenario_variables.party_size.value, 4)
assert.equal(repeatedContext.scenario_variables.seating_preference.value, 'window')

const storage = createMemoryStorage()
const createdFlow = initializeLearningFlow({
  lesson_id: lesson.lesson_id,
  lesson_config: lesson,
  random: () => 0.999,
}, storage)
assert.equal(createdFlow.session_context.scenario_variables.party_size.value, 4)

const storedAttempt = getLessonAttempt(createdFlow.attempt_id, storage)
assert.deepEqual(storedAttempt.session_context, createdFlow.session_context)

const restoredFlow = initializeLearningFlow({
  lesson_id: lesson.lesson_id,
  lesson_config: lesson,
  attempt_id: createdFlow.attempt_id,
  random: () => 0,
}, storage)
assert.equal(restoredFlow.restored, true)
assert.deepEqual(restoredFlow.session_context, createdFlow.session_context)

assert.equal(detectCommunicationStrategy('Could you repeat that, please?'), 'request_repeat')
assert.equal(detectCommunicationStrategy('Pardon?'), 'request_repeat')
assert.equal(detectCommunicationStrategy('Could you speak more slowly?'), 'request_slow')
assert.equal(detectCommunicationStrategy('That was too fast.'), 'request_slow')
assert.equal(detectCommunicationStrategy('A table for two, please.'), null)

const spellingItems = lesson.content.spelling.dialogues.flatMap((dialogue) => dialogue.items)
assert.deepEqual(
  spellingItems.filter((item) => item.required !== false).map((item) => item.answer),
  ['people', 'table', 'window', 'seat', 'menu'],
)
assert.equal(spellingItems.filter((item) => item.required === false).length, 0)

const recognitionWords = lesson.content.recognition.target_vocab_ids.map(
  (vocabId) => lesson.content.vocabulary.find((word) => word.vocab_id === vocabId)?.word,
)
assert.deepEqual(recognitionWords, ['waiter', 'table', 'seat', 'menu', 'people', 'window', 'please'])
assert.deepEqual(Object.keys(lesson.task_language_map), lesson.task_objective.task_list.map((task) => task.task_id))

console.log('Real-life course enhancements: 21/21 checks passed')
