import assert from 'node:assert/strict'

import { createNewLearningFlow } from '../src/engine/learningFlowEngine.js'
import { listLessonAttempts } from '../src/services/lessonResultStorage.js'

function createMemoryStorage() {
  const values = new Map()
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null
    },
    setItem(key, value) {
      values.set(key, String(value))
    },
  }
}

const storage = createMemoryStorage()
const firstFlow = createNewLearningFlow({ lesson_id: 'lesson_0001' }, storage)
const reviewFlow = createNewLearningFlow({
  lesson_id: 'lesson_0001',
  requested_module: 'recognition',
}, storage)

assert.equal(firstFlow.current_module, 'scene')
assert.equal(reviewFlow.current_module, 'recognition')
assert.notEqual(firstFlow.attempt_id, reviewFlow.attempt_id)
assert.equal(listLessonAttempts({ lesson_id: 'lesson_0001' }, storage).length, 2)

console.log('Learning Flow summary actions: 4/4 checks passed')
