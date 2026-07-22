export const PRONUNCIATION_ANALYSIS_STATUS = Object.freeze({
  CORRECT: 'correct',
  DEVIATION_DETECTED: 'deviation_detected',
  TARGET_NOT_RECOGNIZED: 'target_not_recognized',
  UNRECOGNIZED: 'unrecognized',
  TECHNICAL_ERROR: 'technical_error',
  NOT_APPLICABLE: 'not_applicable',
})

const COMMON_ASR_CONFUSIONS = Object.freeze({
  people: ['pupil'],
  table: ['cable', 'label'],
  seat: ['sheet'],
  menu: ['many', 'manual'],
  please: ['police'],
})

function normalizeWord(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function tokenize(value) {
  return typeof value === 'string' ? value.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) || [] : []
}

function isTaskTokenMatch(word, token) {
  return token === word
    || (word.length >= 4 && token.startsWith(word))
    || (token.length >= 4 && word.startsWith(token))
}

/**
 * Selects pronunciation targets from Lesson configuration and active task rules.
 * It does not contain Restaurant task IDs or decide whether a task is complete.
 */
export function selectPronunciationTargetWords(vocabulary = [], taskRules = []) {
  const taskTokens = new Set(taskRules.flatMap((rule) => [
    ...(Array.isArray(rule?.required_intents) ? rule.required_intents : []),
    ...(Array.isArray(rule?.required_entities) ? rule.required_entities : []),
  ]).flatMap((value) => tokenize(String(value).replaceAll('_', ' '))))

  return vocabulary
    .filter((item) => item?.learning_role === 'task_language')
    .filter((item) => {
      const word = normalizeWord(item.word)
      return word && [...taskTokens].some((token) => isTaskTokenMatch(word, token))
    })
    .map((item) => ({ vocab_id: item.vocab_id, word: item.word }))
}

function findRecognizedDeviation(targetWord, recognizedWords) {
  const knownConfusions = COMMON_ASR_CONFUSIONS[targetWord] || []
  return recognizedWords.find((word) => knownConfusions.includes(word)) || null
}

function createPronunciationFeedback(target, recognizedWord) {
  return Object.freeze({
    type: 'pronunciation',
    severity: 'minor',
    target_id: target.vocab_id || '',
    description: `语音识别结果中“${recognizedWord}”可能对应目标词“${target.word}”。`,
    expected: target.word,
    suggestion: `请放慢速度并清楚说出“${target.word}”，可以再听一次标准发音。`,
    needs_review: false,
  })
}

/**
 * ASR-based pronunciation heuristic for the MVP.
 * It reports language feedback only and never returns task completion fields.
 */
export function analyzePronunciation({
  asr_status: asrStatus = 'success',
  transcript = '',
  target_words: targetWords = [],
} = {}) {
  if (asrStatus === 'technical_error') {
    return Object.freeze({
      status: PRONUNCIATION_ANALYSIS_STATUS.TECHNICAL_ERROR,
      recognized_targets: Object.freeze([]),
      deviations: Object.freeze([]),
      language_feedback: Object.freeze([]),
    })
  }

  const recognizedWords = tokenize(transcript)
  if (asrStatus !== 'success' || recognizedWords.length === 0) {
    return Object.freeze({
      status: PRONUNCIATION_ANALYSIS_STATUS.UNRECOGNIZED,
      recognized_targets: Object.freeze([]),
      deviations: Object.freeze([]),
      language_feedback: Object.freeze([]),
    })
  }

  const normalizedTargets = targetWords
    .map((target) => (
      typeof target === 'string' ? { vocab_id: '', word: target } : target
    ))
    .filter((target) => normalizeWord(target?.word))

  if (normalizedTargets.length === 0) {
    return Object.freeze({
      status: PRONUNCIATION_ANALYSIS_STATUS.NOT_APPLICABLE,
      recognized_targets: Object.freeze([]),
      deviations: Object.freeze([]),
      language_feedback: Object.freeze([]),
    })
  }

  const recognizedTargets = normalizedTargets.filter((target) => (
    recognizedWords.includes(normalizeWord(target.word))
  ))
  const deviations = normalizedTargets.flatMap((target) => {
    const targetWord = normalizeWord(target.word)
    if (recognizedWords.includes(targetWord)) return []
    const recognizedWord = findRecognizedDeviation(targetWord, recognizedWords)
    return recognizedWord ? [{ target, recognized_word: recognizedWord }] : []
  })
  const languageFeedback = deviations.map(({ target, recognized_word: recognizedWord }) => (
    createPronunciationFeedback(target, recognizedWord)
  ))

  let status = PRONUNCIATION_ANALYSIS_STATUS.TARGET_NOT_RECOGNIZED
  if (deviations.length > 0) status = PRONUNCIATION_ANALYSIS_STATUS.DEVIATION_DETECTED
  else if (recognizedTargets.length > 0) status = PRONUNCIATION_ANALYSIS_STATUS.CORRECT

  return Object.freeze({
    status,
    recognized_targets: Object.freeze(recognizedTargets.map((target) => target.vocab_id || target.word)),
    deviations: Object.freeze(deviations.map(({ target, recognized_word: recognizedWord }) => Object.freeze({
      target_id: target.vocab_id || '',
      expected: target.word,
      recognized: recognizedWord,
    }))),
    language_feedback: Object.freeze(languageFeedback),
  })
}

export function appendPronunciationFeedback(analysis, pronunciationAnalysis) {
  const pronunciationFeedback = pronunciationAnalysis?.language_feedback || []
  if (pronunciationFeedback.length === 0) return analysis

  return Object.freeze({
    ...analysis,
    language_feedback: Object.freeze([
      ...(analysis.language_feedback || []),
      ...pronunciationFeedback,
    ]),
  })
}
