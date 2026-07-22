const TASK_STATUS_ORDER = ['completed', 'skipped', 'unverified', 'failed']
const LANGUAGE_FEEDBACK_TYPES = new Set([
  'grammar',
  'wording',
  'pronunciation',
  'natural_expression',
])

function unique(items) {
  return [...new Set(items.filter(Boolean))]
}

function createErrorFactory() {
  let errorNumber = 0

  return (details) => {
    errorNumber += 1
    return {
      error_id: `error_${String(errorNumber).padStart(5, '0')}`,
      type: details.type,
      source: details.source,
      target_id: details.target_id || '',
      user_input: details.user_input || '',
      expected: details.expected || '',
      description: details.description || '',
      severity: details.severity || 'minor',
      suggestion: details.suggestion || '',
      needs_review: Boolean(details.needs_review),
    }
  }
}

function normalizeVocabularyResult(recognitionResult) {
  return {
    total_words: recognitionResult.total_words || 0,
    first_try_correct: recognitionResult.first_try_correct || 0,
    retry_correct: recognitionResult.retry_correct || 0,
    wrong_words: [...(recognitionResult.wrong_words || [])],
    needs_review: [...(recognitionResult.needs_review || [])],
  }
}

function normalizeSpellingResult(spellingResult) {
  return {
    total_items: spellingResult.total_items || 0,
    first_try_correct: spellingResult.first_try_correct || 0,
    retry_correct: spellingResult.retry_correct || 0,
    revealed_answers: spellingResult.revealed_answers || 0,
    mistakes: (spellingResult.mistakes || []).map((mistake) => ({ ...mistake })),
  }
}

function normalizeRoleplayResult(roleplayResult) {
  return {
    completed_states: [...(roleplayResult.completed_states || [])],
    skipped_tasks: [...(roleplayResult.skipped_tasks || [])],
    unverified_tasks: [...(roleplayResult.unverified_tasks || [])],
    attempt_history: (roleplayResult.attempt_history || []).map((attempt) => ({ ...attempt })),
  }
}

function collectCompletedTaskIds(roleplayResult) {
  return unique((roleplayResult.attempt_history || []).flatMap((attempt) => attempt.task_completed || []))
}

function countTaskAttempts(taskId, status, roleplayResult) {
  const recordedAttempts = (roleplayResult.attempt_history || []).filter((attempt) => (
    attempt.task_id === taskId
    || (attempt.attempted_tasks || []).includes(taskId)
    || (attempt.task_completed || []).includes(taskId)
    || (attempt.skipped_tasks || []).includes(taskId)
  )).length

  if (status === 'skipped') return Math.max(recordedAttempts, 3)
  if (status === 'completed') return Math.max(recordedAttempts, 1)
  return recordedAttempts
}

function buildTaskResults(roleplayResult) {
  const completedTasks = collectCompletedTaskIds(roleplayResult)
  const skippedTasks = unique(roleplayResult.skipped_tasks || [])
  const unverifiedTasks = unique(roleplayResult.unverified_tasks || [])
  const failedTasks = unique(roleplayResult.failed_tasks || [])
  const taskNames = roleplayResult.task_names || {}
  const allTaskIds = unique([...completedTasks, ...skippedTasks, ...unverifiedTasks, ...failedTasks])

  return allTaskIds.map((taskId) => {
    const status = TASK_STATUS_ORDER.find((candidate) => {
      if (candidate === 'completed') return completedTasks.includes(taskId)
      if (candidate === 'skipped') return skippedTasks.includes(taskId)
      if (candidate === 'unverified') return unverifiedTasks.includes(taskId)
      return failedTasks.includes(taskId)
    }) || 'unverified'

    return {
      task_id: taskId,
      name: taskNames[taskId] || taskId,
      status,
      attempt_count: countTaskAttempts(taskId, status, roleplayResult),
      needs_review: status === 'skipped' || status === 'failed',
    }
  })
}

function collectLanguageFeedback(roleplayResult) {
  const directFeedback = roleplayResult.language_feedback || []
  const attemptFeedback = (roleplayResult.attempt_history || [])
    .flatMap((attempt) => attempt.language_feedback || [])
  return [...directFeedback, ...attemptFeedback]
}

function defaultNeedsReview(feedback) {
  if (typeof feedback.needs_review === 'boolean') return feedback.needs_review
  if (feedback.type === 'task') return true
  return feedback.severity === 'major'
}

function buildLanguageResult(recognitionResult, spellingResult, roleplayResult, taskResults) {
  const createError = createErrorFactory()
  const errors = []
  const languageResult = {
    pronunciation: [],
    grammar: [],
    wording: [],
    natural_expression: [],
    errors,
  }

  unique(recognitionResult.needs_review || []).forEach((vocabId) => {
    errors.push(createError({
      type: 'vocabulary',
      source: 'recognition',
      target_id: vocabId,
      expected: vocabId,
      description: 'Recognition retry remained incorrect.',
      severity: 'minor',
      suggestion: 'Review the word and listen again.',
      needs_review: true,
    }))
  })

  unique(spellingResult.needs_review || []).forEach((targetId) => {
    const mistake = (spellingResult.mistakes || []).find((item) => (
      item.vocab_id === targetId || item.answer === targetId || item.word === targetId
    )) || {}
    errors.push(createError({
      type: 'spelling',
      source: 'spelling',
      target_id: mistake.vocab_id || targetId,
      user_input: mistake.user_input,
      expected: mistake.answer || mistake.word || targetId,
      description: 'The answer was revealed after the final spelling attempt.',
      severity: 'minor',
      suggestion: 'Practice the correct spelling in the full sentence.',
      needs_review: true,
    }))
  })

  collectLanguageFeedback(roleplayResult).forEach((feedback) => {
    const type = LANGUAGE_FEEDBACK_TYPES.has(feedback.type)
      ? feedback.type
      : 'natural_expression'
    const error = createError({
      ...feedback,
      type,
      source: 'roleplay',
      expected: feedback.expected || feedback.suggestion,
      description: feedback.description || 'Roleplay language feedback.',
      needs_review: defaultNeedsReview(feedback),
    })
    errors.push(error)

    if (Object.hasOwn(languageResult, type) && type !== 'errors') {
      languageResult[type].push({
        error_id: error.error_id,
        severity: error.severity,
        suggestion: error.suggestion,
      })
    }
  })

  taskResults.filter((task) => task.needs_review).forEach((task) => {
    errors.push(createError({
      type: 'task',
      source: 'roleplay',
      target_id: task.task_id,
      description: 'The real-life task was not completed.',
      severity: 'major',
      suggestion: 'Retry the incomplete real-life task.',
      needs_review: true,
    }))
  })

  return languageResult
}

function buildReviewItems(errors) {
  return errors
    .filter((error) => error.needs_review)
    .map((error) => ({ type: 'error', error_id: error.error_id }))
}

function calculateLessonStatus(taskResults) {
  if (taskResults.some((task) => task.status === 'unverified')) return 'interrupted'

  const completedTasks = taskResults.filter((task) => task.status === 'completed').length
  if (completedTasks >= 4) return 'fully_completed'
  if (completedTasks === 3) return 'passed'
  return 'not_passed'
}

function calculateRecommendedAction(lessonStatus, reviewItems) {
  if (lessonStatus === 'interrupted') return 'resume_lesson'
  if (lessonStatus === 'not_passed') return 'retry_incomplete_tasks'
  if (lessonStatus === 'passed' || reviewItems.length > 0) return 'continue_or_review'
  return 'continue_next_lesson'
}

export function buildLessonResult({
  recognition_result: recognitionResult,
  spelling_result: spellingResult,
  roleplay_result: roleplayResult,
  result_id: resultId = '',
  user_id: userId = '',
  lesson_id: lessonId = '',
  attempt_id: attemptId = '',
}) {
  if (!recognitionResult || !spellingResult || !roleplayResult) {
    throw new Error('Recognition, Spelling, and Roleplay results are required')
  }

  const taskResults = buildTaskResults(roleplayResult)
  const languageResult = buildLanguageResult(
    recognitionResult,
    spellingResult,
    roleplayResult,
    taskResults,
  )
  const reviewItems = buildReviewItems(languageResult.errors)
  const lessonStatus = calculateLessonStatus(taskResults)

  return {
    result_schema_version: '1.0',
    result_id: resultId,
    user_id: userId,
    lesson_id: lessonId,
    attempt_id: attemptId,
    lesson_status: lessonStatus,
    task_results: taskResults,
    vocabulary_result: normalizeVocabularyResult(recognitionResult),
    spelling_result: normalizeSpellingResult(spellingResult),
    roleplay_result: normalizeRoleplayResult(roleplayResult),
    language_result: languageResult,
    review_items: reviewItems,
    recommended_action: calculateRecommendedAction(lessonStatus, reviewItems),
  }
}
