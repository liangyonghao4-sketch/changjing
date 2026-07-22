/**
 * Creates read-only Recognition question data from the validated lesson interface.
 * This module does not write lesson results or modify Lesson configuration.
 */

export const RECOGNITION_PHASES = Object.freeze({
  FIRST_ROUND: 'FIRST_ROUND',
  RETRY_ROUND: 'RETRY_ROUND',
  COMPLETED: 'COMPLETED',
})

function shuffle(items, random = Math.random) {
  const shuffled = [...items]

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }

  return shuffled
}

function getRecognitionTargetVocabulary(lessonData) {
  const recognition = lessonData.getRecognition()
  const vocabulary = lessonData.getVocabulary()
  const vocabularyById = new Map(vocabulary.map((word) => [word.vocab_id, word]))

  const targetVocabulary = recognition.target_vocab_ids.map((vocabId) => vocabularyById.get(vocabId))

  if (targetVocabulary.some((word) => !word)) {
    throw new Error('Recognition target vocabulary is missing from the Lesson configuration')
  }

  return targetVocabulary
}

function getRecognitionExternalDistractors(lessonData) {
  const recognition = lessonData.getRecognition()
  const distractorWords = recognition.distractor_words || []

  if (distractorWords.length < recognition.options_per_question - 1) {
    throw new Error('Recognition requires enough configured external distractor words')
  }

  return distractorWords.map((word) => Object.freeze({
    vocab_id: `distractor_${word}`,
    word,
  }))
}

function createRecognitionQuestion(
  targetWord,
  targetVocabulary,
  externalDistractors,
  optionsPerQuestion,
  random = Math.random,
) {
  const sceneDistractors = targetVocabulary.filter((word) => word.vocab_id !== targetWord.vocab_id)
  const requiredExternalDistractor = shuffle(externalDistractors, random)[0]
  const remainingCandidates = [
    ...sceneDistractors,
    ...externalDistractors.filter((word) => word.vocab_id !== requiredExternalDistractor.vocab_id),
  ]

  if (remainingCandidates.length < optionsPerQuestion - 2) {
    throw new Error('Not enough configured vocabulary to create Recognition options')
  }

  const optionWords = [
    requiredExternalDistractor,
    ...shuffle(remainingCandidates, random).slice(0, optionsPerQuestion - 2),
    targetWord,
  ]

  return Object.freeze({
    question_id: `recognition_${targetWord.vocab_id}`,
    target_vocab_id: targetWord.vocab_id,
    options: Object.freeze(shuffle(optionWords, random)),
  })
}

export function createRecognitionQuestionSet(lessonData, random = Math.random) {
  const recognition = lessonData.getRecognition()
  const targetVocabulary = getRecognitionTargetVocabulary(lessonData)
  const externalDistractors = getRecognitionExternalDistractors(lessonData)

  if (recognition.options_per_question !== 4) {
    throw new Error('Recognition MVP requires four options per question')
  }

  const questions = shuffle(targetVocabulary, random).map((targetWord) => (
    createRecognitionQuestion(
      targetWord,
      targetVocabulary,
      externalDistractors,
      recognition.options_per_question,
      random,
    )
  ))

  return Object.freeze({
    total_questions: questions.length,
    questions: Object.freeze(questions),
  })
}

export function createRecognitionRetryQuestionSet(lessonData, retryTargetIds, random = Math.random) {
  const recognition = lessonData.getRecognition()
  const recognitionVocabulary = getRecognitionTargetVocabulary(lessonData)
  const externalDistractors = getRecognitionExternalDistractors(lessonData)
  const targetVocabulary = recognitionVocabulary
    .filter((word) => retryTargetIds.includes(word.vocab_id))

  if (recognition.options_per_question !== 4) {
    throw new Error('Recognition MVP requires four options per question')
  }

  const questions = shuffle(targetVocabulary, random).map((targetWord) => (
    createRecognitionQuestion(
      targetWord,
      recognitionVocabulary,
      externalDistractors,
      recognition.options_per_question,
      random,
    )
  ))

  return Object.freeze({
    total_questions: questions.length,
    questions: Object.freeze(questions),
  })
}

export function createTemporaryRecognitionResult(totalWords) {
  return {
    total_words: totalWords,
    first_try_correct: 0,
    retry_correct: 0,
    wrong_words: [],
    needs_review: [],
    attempt_history: [],
    skipped_questions: [],
  }
}

export function evaluateRecognitionAnswer(
  question,
  selectedVocabId,
  phase = RECOGNITION_PHASES.FIRST_ROUND,
) {
  if (!selectedVocabId) {
    throw new Error('A Recognition option must be selected before submission')
  }

  if (phase !== RECOGNITION_PHASES.FIRST_ROUND && phase !== RECOGNITION_PHASES.RETRY_ROUND) {
    throw new Error(`Recognition answers cannot be evaluated during ${phase}`)
  }

  const attempt = phase === RECOGNITION_PHASES.FIRST_ROUND ? 1 : 2
  const result = selectedVocabId === question.target_vocab_id ? 'correct' : 'incorrect'

  return {
    question_id: question.question_id,
    target_vocab_id: question.target_vocab_id,
    selected_vocab_id: selectedVocabId,
    phase,
    result,
    attempt,
    needs_review: result === 'incorrect' && phase === RECOGNITION_PHASES.RETRY_ROUND,
  }
}

export function applyRecognitionEvaluation(temporaryResult, evaluation) {
  const duplicateAttempt = temporaryResult.attempt_history.some((attempt) => (
    attempt.target_vocab_id === evaluation.target_vocab_id
    && attempt.phase === evaluation.phase
  ))

  if (duplicateAttempt) {
    throw new Error('Each Recognition word can only be answered once per round')
  }

  const nextResult = {
    ...temporaryResult,
    attempt_history: [...temporaryResult.attempt_history, evaluation],
  }

  if (evaluation.result === 'correct') {
    if (evaluation.phase === RECOGNITION_PHASES.FIRST_ROUND) nextResult.first_try_correct += 1
    if (evaluation.phase === RECOGNITION_PHASES.RETRY_ROUND) nextResult.retry_correct += 1
    return nextResult
  }

  if (evaluation.needs_review) {
    nextResult.wrong_words = [...new Set([...nextResult.wrong_words, evaluation.target_vocab_id])]
    nextResult.needs_review = [...new Set([...nextResult.needs_review, evaluation.target_vocab_id])]
  }

  return nextResult
}

export function getRecognitionRoundAttempts(temporaryResult, targetVocabId, phase) {
  return temporaryResult.attempt_history.filter((attempt) => (
    attempt.target_vocab_id === targetVocabId && attempt.phase === phase
  ))
}

export function isRecognitionRoundComplete(temporaryResult, targetVocabIds, phase) {
  const completedTargetIds = new Set(
    temporaryResult.attempt_history
      .filter((attempt) => attempt.phase === phase)
      .map((attempt) => attempt.target_vocab_id),
  )

  return targetVocabIds.every((targetVocabId) => completedTargetIds.has(targetVocabId))
}

export function canCompleteRecognition(temporaryResult, firstRoundTargetIds, retryTargetIds = []) {
  const firstRoundComplete = isRecognitionRoundComplete(
    temporaryResult,
    firstRoundTargetIds,
    RECOGNITION_PHASES.FIRST_ROUND,
  )
  const firstRoundWrongIds = [...new Set(
    temporaryResult.attempt_history
      .filter((attempt) => (
        attempt.phase === RECOGNITION_PHASES.FIRST_ROUND
        && attempt.result === 'incorrect'
      ))
      .map((attempt) => attempt.target_vocab_id),
  )]
  const expectedRetryIds = retryTargetIds.length > 0 ? retryTargetIds : firstRoundWrongIds
  const retryTargetsMatchFirstRoundErrors = (
    expectedRetryIds.length === firstRoundWrongIds.length
    && expectedRetryIds.every((targetVocabId) => firstRoundWrongIds.includes(targetVocabId))
  )

  return firstRoundComplete && retryTargetsMatchFirstRoundErrors && isRecognitionRoundComplete(
    temporaryResult,
    expectedRetryIds,
    RECOGNITION_PHASES.RETRY_ROUND,
  )
}

export function skipRecognitionQuestion(temporaryResult, question) {
  return {
    ...temporaryResult,
    skipped_questions: [...new Set([...temporaryResult.skipped_questions, question.target_vocab_id])],
  }
}

export function createFinalRecognitionResult(temporaryResult) {
  return Object.freeze({
    total_words: temporaryResult.total_words,
    first_try_correct: temporaryResult.first_try_correct,
    retry_correct: temporaryResult.retry_correct,
    wrong_words: Object.freeze([...temporaryResult.wrong_words]),
    needs_review: Object.freeze([...temporaryResult.needs_review]),
  })
}
