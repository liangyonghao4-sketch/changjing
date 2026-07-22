/**
 * Deterministic Spelling evaluation for dialogue cloze items.
 * This module never calls AI and never writes lesson_result.
 */

export function normalizeSpellingInput(input, caseSensitive = false) {
  const trimmedInput = input.trim()
  return caseSensitive ? trimmedInput : trimmedInput.toLowerCase()
}

export function createTemporarySpellingResult(totalItems) {
  return {
    total_items: totalItems,
    first_try_correct: 0,
    retry_correct: 0,
    revealed_answers: 0,
    mistakes: [],
    attempt_history: [],
    needs_review: [],
  }
}

export function evaluateSpellingAnswer({
  item,
  userInput,
  previousAttemptCount = 0,
  attemptLimit = 3,
  caseSensitive = false,
  targetVocabId = '',
}) {
  const normalizedInput = normalizeSpellingInput(userInput, caseSensitive)

  if (!normalizedInput) {
    throw new Error('A spelling answer is required before submission')
  }

  const normalizedAnswer = normalizeSpellingInput(item.answer, caseSensitive)
  const attempt = previousAttemptCount + 1
  const result = normalizedInput === normalizedAnswer ? 'correct' : 'incorrect'
  const needsReview = result === 'incorrect' && attempt >= attemptLimit

  return {
    sentence_id: item.sentence_id,
    target_vocab_id: targetVocabId,
    word: item.answer,
    user_input: userInput.trim(),
    normalized_input: normalizedInput,
    result,
    attempt,
    needs_review: needsReview,
    revealed_answer: needsReview,
  }
}

export function applySpellingEvaluation(temporaryResult, evaluation) {
  const nextResult = {
    ...temporaryResult,
    attempt_history: [...temporaryResult.attempt_history, evaluation],
  }

  if (evaluation.result === 'correct') {
    if (evaluation.attempt === 1) nextResult.first_try_correct += 1
    if (evaluation.attempt > 1) nextResult.retry_correct += 1
    return nextResult
  }

  if (evaluation.revealed_answer) {
    nextResult.revealed_answers += 1
    nextResult.mistakes = [
      ...nextResult.mistakes,
      {
        vocab_id: evaluation.target_vocab_id,
        answer: evaluation.word,
        word: evaluation.word,
        user_input: evaluation.user_input,
        attempts: evaluation.attempt,
      },
    ]
    nextResult.needs_review = [
      ...new Set([...nextResult.needs_review, evaluation.target_vocab_id || evaluation.word]),
    ]
  }

  return nextResult
}

export function createFinalSpellingResult(temporaryResult) {
  return Object.freeze({
    total_items: temporaryResult.total_items,
    first_try_correct: temporaryResult.first_try_correct,
    retry_correct: temporaryResult.retry_correct,
    revealed_answers: temporaryResult.revealed_answers,
    mistakes: Object.freeze(temporaryResult.mistakes.map((mistake) => Object.freeze({ ...mistake }))),
    needs_review: Object.freeze([...temporaryResult.needs_review]),
  })
}
