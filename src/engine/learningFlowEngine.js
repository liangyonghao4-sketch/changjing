import { buildLessonResult } from './lessonResultBuilder.js'
import {
  ATTEMPT_STATUS,
  completeLessonAttempt,
  createLessonAttempt,
  getLatestResumableAttempt,
  getLessonAttempt,
  listLessonAttempts,
  resumeLessonAttempt,
  saveLessonProgress,
} from '../services/lessonResultStorage.js'
import { createLessonSessionContext } from './lessonSessionContext.js'

export const LEARNING_FLOW_MODULES = Object.freeze([
  'scene',
  'recognition',
  'spelling',
  'roleplay',
  'summary',
])

function isLearningModule(moduleName) {
  return LEARNING_FLOW_MODULES.includes(moduleName)
}

function normalizeModule(moduleName) {
  return isLearningModule(moduleName) ? moduleName : LEARNING_FLOW_MODULES[0]
}

function createFlowState(attempt, restored) {
  const currentModule = normalizeModule(attempt.current_module)
  const moduleProgress = attempt.module_progress || {}

  return Object.freeze({
    lesson_id: attempt.lesson_id,
    attempt_id: attempt.attempt_id,
    current_module: currentModule,
    lifecycle_status: attempt.lifecycle_status,
    module_progress: moduleProgress,
    current_module_progress: moduleProgress[currentModule] || null,
    session_context: attempt.session_context || {},
    restored,
  })
}

function findRequestedAttempt(lessonId, attemptId, storage) {
  if (!attemptId) return null

  try {
    const attempt = getLessonAttempt(attemptId, storage)
    return attempt.lesson_id === lessonId ? attempt : null
  } catch {
    return null
  }
}

function createResultId(attemptId) {
  return `result_${attemptId.replace(/^attempt_/, '')}`
}

function completeRoleplayFlow(flow, roleplayResult, storage) {
  if (!roleplayResult) {
    throw new Error('roleplay_result is required to complete the Lesson')
  }

  const attempt = getLessonAttempt(flow.attempt_id, storage)
  if (attempt.lifecycle_status !== ATTEMPT_STATUS.LEARNING) {
    throw new Error('Only a learning attempt can generate lesson_result')
  }

  const temporaryResults = {
    ...attempt.temporary_results,
    roleplay_result: roleplayResult,
  }
  const recognitionResult = temporaryResults.recognition_result
  const spellingResult = temporaryResults.spelling_result

  if (!recognitionResult || !spellingResult) {
    throw new Error('Recognition and Spelling results are required before Roleplay completion')
  }

  const lessonResult = buildLessonResult({
    recognition_result: recognitionResult,
    spelling_result: spellingResult,
    roleplay_result: roleplayResult,
    result_id: createResultId(attempt.attempt_id),
    user_id: attempt.user_id,
    lesson_id: attempt.lesson_id,
    attempt_id: attempt.attempt_id,
  })

  saveLessonProgress(attempt.attempt_id, {
    current_module: 'summary',
    current_progress: {},
    temporary_results: { roleplay_result: roleplayResult },
  }, storage)

  const completedAttempt = completeLessonAttempt(
    attempt.attempt_id,
    lessonResult,
    storage,
  )

  return createFlowState(completedAttempt, false)
}

export function getNextLearningModule(currentModule) {
  const currentIndex = LEARNING_FLOW_MODULES.indexOf(currentModule)
  if (currentIndex < 0) throw new Error(`Unknown Learning Flow module: ${currentModule}`)
  return LEARNING_FLOW_MODULES[currentIndex + 1] || null
}

export function initializeLearningFlow({
  lesson_id: lessonId,
  requested_module: requestedModule = 'scene',
  attempt_id: requestedAttemptId = '',
  lesson_config: lessonConfig,
  random,
}, storage) {
  if (!lessonId) throw new Error('lesson_id is required to initialize the Learning Flow')

  let attempt = findRequestedAttempt(lessonId, requestedAttemptId, storage)

  if (!attempt) {
    attempt = getLatestResumableAttempt({ lesson_id: lessonId }, storage)
  }

  if (attempt) {
    const restoredAttempt = attempt.lifecycle_status === ATTEMPT_STATUS.INTERRUPTED
      ? resumeLessonAttempt(attempt.attempt_id, storage)
      : attempt
    return createFlowState(restoredAttempt, true)
  }

  const createdAttempt = createLessonAttempt({
    lesson_id: lessonId,
    current_module: normalizeModule(requestedModule),
    session_context: createLessonSessionContext({
      lesson: lessonConfig,
      previousAttempts: listLessonAttempts({ lesson_id: lessonId }, storage),
      random,
    }),
  }, storage)

  return createFlowState(createdAttempt, false)
}

export function createNewLearningFlow({
  lesson_id: lessonId,
  requested_module: requestedModule = 'scene',
  lesson_config: lessonConfig,
  random,
}, storage) {
  if (!lessonId) throw new Error('lesson_id is required to create a new Learning Flow')

  const attempt = createLessonAttempt({
    lesson_id: lessonId,
    current_module: normalizeModule(requestedModule),
    session_context: createLessonSessionContext({
      lesson: lessonConfig,
      previousAttempts: listLessonAttempts({ lesson_id: lessonId }, storage),
      random,
    }),
  }, storage)

  return createFlowState(attempt, false)
}

export function advanceLearningFlow(flow, { module_result: moduleResult } = {}, storage) {
  if (!flow?.attempt_id || !isLearningModule(flow.current_module)) {
    throw new Error('A valid Learning Flow state is required')
  }

  const nextModule = getNextLearningModule(flow.current_module)
  if (!nextModule) return flow

  if (flow.current_module === 'roleplay') {
    return completeRoleplayFlow(flow, moduleResult, storage)
  }

  const temporaryResults = moduleResult === undefined
    ? undefined
    : { [`${flow.current_module}_result`]: moduleResult }

  const updatedAttempt = saveLessonProgress(flow.attempt_id, {
    current_module: nextModule,
    current_progress: {},
    temporary_results: temporaryResults,
  }, storage)

  return createFlowState(updatedAttempt, false)
}

export function saveLearningFlowProgress(flow, {
  current_progress: currentProgress,
  temporary_results: temporaryResults,
  module_progress: moduleProgress,
} = {}, storage) {
  if (!flow?.attempt_id || !isLearningModule(flow.current_module)) {
    throw new Error('A valid Learning Flow state is required')
  }

  const updatedAttempt = saveLessonProgress(flow.attempt_id, {
    current_module: flow.current_module,
    current_progress: currentProgress,
    temporary_results: temporaryResults,
    module_progress: moduleProgress,
  }, storage)

  return createFlowState(updatedAttempt, false)
}
