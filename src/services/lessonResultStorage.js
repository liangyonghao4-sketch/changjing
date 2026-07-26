export const LESSON_ATTEMPT_STORAGE_KEY = 'ai-english-learning-engine:lesson-attempts:v1'

export const ATTEMPT_STATUS = Object.freeze({
  LEARNING: 'learning',
  INTERRUPTED: 'interrupted',
  COMPLETED: 'completed',
})

function getDefaultStorage() {
  if (!globalThis.localStorage) {
    throw new Error('LocalStorage is not available in this environment')
  }
  return globalThis.localStorage
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function createEmptyStore() {
  return {
    storage_schema_version: '1.0',
    attempts: {},
  }
}

function readStore(storage = getDefaultStorage()) {
  const storedValue = storage.getItem(LESSON_ATTEMPT_STORAGE_KEY)
  if (!storedValue) return createEmptyStore()

  const parsed = JSON.parse(storedValue)
  if (!parsed || parsed.storage_schema_version !== '1.0' || typeof parsed.attempts !== 'object') {
    throw new Error('Stored Lesson attempts have an unsupported structure')
  }

  return parsed
}

function writeStore(store, storage = getDefaultStorage()) {
  storage.setItem(LESSON_ATTEMPT_STORAGE_KEY, JSON.stringify(store))
}

function getAttemptOrThrow(store, attemptId) {
  const attempt = store.attempts[attemptId]
  if (!attempt) throw new Error(`Lesson attempt not found: ${attemptId}`)
  return attempt
}

function currentTimestamp() {
  return new Date().toISOString()
}

export function createAttemptId() {
  const randomPart = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  return `attempt_${randomPart}`
}

export function createLessonAttempt({
  user_id: userId = '',
  lesson_id: lessonId,
  current_module: currentModule = 'scene',
  current_progress: currentProgress = {},
  temporary_results: temporaryResults = {},
  module_progress: moduleProgress = {},
  session_context: sessionContext = {},
}, storage = getDefaultStorage()) {
  if (!lessonId) throw new Error('lesson_id is required to create a Lesson attempt')

  const store = readStore(storage)
  let attemptId = createAttemptId()
  while (store.attempts[attemptId]) attemptId = createAttemptId()

  const timestamp = currentTimestamp()
  const attempt = {
    attempt_id: attemptId,
    user_id: userId,
    lesson_id: lessonId,
    lifecycle_status: ATTEMPT_STATUS.LEARNING,
    start_time: timestamp,
    updated_time: timestamp,
    completed_time: null,
    current_module: currentModule,
    current_progress: clone(currentProgress),
    temporary_results: clone(temporaryResults),
    module_progress: clone(moduleProgress),
    session_context: clone(sessionContext),
    lesson_result: null,
  }

  store.attempts[attemptId] = attempt
  writeStore(store, storage)
  return clone(attempt)
}

export function saveLessonProgress(attemptId, {
  current_module: currentModule,
  current_progress: currentProgress,
  temporary_results: temporaryResults,
  module_progress: moduleProgress,
} = {}, storage = getDefaultStorage()) {
  const store = readStore(storage)
  const attempt = getAttemptOrThrow(store, attemptId)

  if (attempt.lifecycle_status === ATTEMPT_STATUS.COMPLETED) {
    throw new Error('A completed Lesson attempt cannot be changed')
  }

  if (currentModule !== undefined) attempt.current_module = currentModule
  if (currentProgress !== undefined) attempt.current_progress = clone(currentProgress)
  if (temporaryResults !== undefined) {
    attempt.temporary_results = {
      ...attempt.temporary_results,
      ...clone(temporaryResults),
    }
  }
  if (moduleProgress !== undefined) {
    attempt.module_progress = {
      ...(attempt.module_progress || {}),
      ...clone(moduleProgress),
    }
  }
  attempt.updated_time = currentTimestamp()

  writeStore(store, storage)
  return clone(attempt)
}

export function interruptLessonAttempt(attemptId, progress = {}, storage = getDefaultStorage()) {
  const updatedAttempt = saveLessonProgress(attemptId, progress, storage)
  const store = readStore(storage)
  const attempt = getAttemptOrThrow(store, updatedAttempt.attempt_id)
  attempt.lifecycle_status = ATTEMPT_STATUS.INTERRUPTED
  attempt.updated_time = currentTimestamp()
  writeStore(store, storage)
  return clone(attempt)
}

export function resumeLessonAttempt(attemptId, storage = getDefaultStorage()) {
  const store = readStore(storage)
  const attempt = getAttemptOrThrow(store, attemptId)

  if (attempt.lifecycle_status === ATTEMPT_STATUS.COMPLETED) {
    throw new Error('A completed Lesson attempt cannot be resumed')
  }

  attempt.lifecycle_status = ATTEMPT_STATUS.LEARNING
  attempt.updated_time = currentTimestamp()
  writeStore(store, storage)
  return clone(attempt)
}

export function completeLessonAttempt(attemptId, lessonResult, storage = getDefaultStorage()) {
  if (!lessonResult || typeof lessonResult !== 'object') {
    throw new Error('A final lesson_result is required')
  }

  const store = readStore(storage)
  const attempt = getAttemptOrThrow(store, attemptId)

  if (attempt.lifecycle_status === ATTEMPT_STATUS.COMPLETED) {
    throw new Error('Lesson attempt is already completed')
  }

  const timestamp = currentTimestamp()
  attempt.lifecycle_status = ATTEMPT_STATUS.COMPLETED
  attempt.updated_time = timestamp
  attempt.completed_time = timestamp
  attempt.lesson_result = clone(lessonResult)
  writeStore(store, storage)
  return clone(attempt)
}

export function getLessonAttempt(attemptId, storage = getDefaultStorage()) {
  const store = readStore(storage)
  return clone(getAttemptOrThrow(store, attemptId))
}

export function listLessonAttempts({ user_id: userId, lesson_id: lessonId } = {}, storage = getDefaultStorage()) {
  const store = readStore(storage)
  return Object.values(store.attempts)
    .filter((attempt) => userId === undefined || attempt.user_id === userId)
    .filter((attempt) => lessonId === undefined || attempt.lesson_id === lessonId)
    .sort((left, right) => right.updated_time.localeCompare(left.updated_time))
    .map(clone)
}

export function getLatestResumableAttempt(filters = {}, storage = getDefaultStorage()) {
  return listLessonAttempts(filters, storage).find((attempt) => (
    attempt.lifecycle_status === ATTEMPT_STATUS.LEARNING
    || attempt.lifecycle_status === ATTEMPT_STATUS.INTERRUPTED
  )) || null
}

export function clearLessonAttempts(storage = getDefaultStorage()) {
  storage.removeItem(LESSON_ATTEMPT_STORAGE_KEY)
}
