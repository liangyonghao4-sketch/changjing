export const MIN_ACTIONABLE_INTENT_CONFIDENCE = 0.7

const ALLOWED_FEEDBACK_TYPES = new Set([
  'grammar',
  'wording',
  'pronunciation',
  'natural_expression',
])

const OFF_TOPIC_PATTERN = /\b(off[- ]?topic|unrelated|irrelevant|not related)\b|restaurant scenario|current scenario/i
const CONTEXT_ONLY_NATURAL_PATTERN = /\bcould be more concise\b|\bis natural but\b|\bslightly unnatural in this context\b|\bcould be more natural in (?:this|a|the)\b[^.]*\bcontext\b/i
const INCOMPLETE_INPUT_PATTERN = /(?:\.{3}|…+)\s*$/
const SPELLING_FEEDBACK_PATTERN = /\bspell(?:ing|ed)?\b|\bmisspell(?:ing|ed)?\b|\btypo\b|\bletter\b/i
const TABLE_WORDING_PATTERN = /\b(?:one table for me|give me (?:one|a) table)\b/i
const TABLE_WORDING_SUGGESTION_PATTERN = /\ba table for one\b|\bi(?:'|’)d like a table\b/i
const REQUEST_TARGET_ALIASES = Object.freeze({
  seat: ['seat', 'sit'],
  replacement: ['replace', 'replacement', 'change'],
})

function isPlainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
}

function parseActiveTaskRules(request) {
  let context
  try {
    context = JSON.parse(request?.context)
  } catch {
    context = null
  }

  const activeTaskSet = new Set(Array.isArray(request?.active_tasks) ? request.active_tasks : [])
  const suppliedRules = isPlainObject(context) && Array.isArray(context.active_task_rules)
    ? context.active_task_rules
    : []

  return suppliedRules.filter(
    (rule) => isPlainObject(rule) && activeTaskSet.has(rule.task_id),
  )
}

function feedbackText(feedback) {
  return [feedback.description, feedback.suggestion, feedback.expected]
    .filter((value) => typeof value === 'string')
    .join(' ')
}

function normalizeFeedback(feedback, userInput = '') {
  if (!Array.isArray(feedback)) return feedback

  return feedback.flatMap((item) => {
    if (!isPlainObject(item)) return [item]

    const text = feedbackText(item)
    let mappedType = item.type === 'spelling' ? 'wording' : item.type

    if (mappedType === 'pronunciation') {
      if (SPELLING_FEEDBACK_PATTERN.test(text)) mappedType = 'wording'
      else return []
    }

    if (mappedType === 'natural_expression'
      && (TABLE_WORDING_PATTERN.test(userInput) || TABLE_WORDING_SUGGESTION_PATTERN.test(text))) {
      mappedType = 'wording'
    }

    if (!ALLOWED_FEEDBACK_TYPES.has(mappedType)) return []

    if (mappedType === 'natural_expression'
      && (OFF_TOPIC_PATTERN.test(text) || CONTEXT_ONLY_NATURAL_PATTERN.test(text))) {
      return []
    }

    return [{ ...item, type: mappedType }]
  })
}

function createDeterministicWordingFeedback(userInput) {
  if (!TABLE_WORDING_PATTERN.test(userInput)) return null

  return {
    type: 'wording',
    severity: 'minor',
    description: 'The request is understandable but sounds too direct or uses unnatural word order.',
    suggestion: 'A table for one, please.',
    expected: 'A table for one, please.',
    needs_review: false,
  }
}

function isSingleEditOrAdjacentSwap(value, target) {
  if (value === target) return true

  if (value.length === target.length) {
    const differences = [...value].flatMap((character, index) => (
      character === target[index] ? [] : [index]
    ))
    return differences.length === 2
      && differences[1] === differences[0] + 1
      && value[differences[0]] === target[differences[1]]
      && value[differences[1]] === target[differences[0]]
  }

  if (Math.abs(value.length - target.length) !== 1) return false
  const [shorter, longer] = value.length < target.length ? [value, target] : [target, value]
  let shortIndex = 0
  let longIndex = 0
  let skipped = false

  while (shortIndex < shorter.length && longIndex < longer.length) {
    if (shorter[shortIndex] === longer[longIndex]) {
      shortIndex += 1
      longIndex += 1
    } else if (!skipped) {
      skipped = true
      longIndex += 1
    } else {
      return false
    }
  }

  return true
}

function hasIntentEvidence(intent, userInput) {
  if (typeof intent !== 'string' || !intent.startsWith('request_')) return true

  const target = intent.slice('request_'.length)
  const aliases = REQUEST_TARGET_ALIASES[target] || [target.replaceAll('_', ' ')]
  const inputWords = userInput.toLowerCase().match(/[a-z]+/g) || []

  return aliases.some((alias) => {
    const normalizedAlias = alias.toLowerCase()
    if (new RegExp(`\\b${normalizedAlias}\\b`, 'i').test(userInput)) return true
    if (normalizedAlias.includes(' ') || normalizedAlias.length < 4) return false
    return inputWords.some((word) => isSingleEditOrAdjacentSwap(word, normalizedAlias))
  })
}

/**
 * Applies deterministic product policy to provider analysis before validation.
 * It never decides task completion; it only constrains what may reach the
 * validator and Task State Machine.
 */
export function applyAiInterpretationPolicy(
  response,
  request,
  { minActionableConfidence = MIN_ACTIONABLE_INTENT_CONFIDENCE } = {},
) {
  if (!isPlainObject(response)) return response

  const activeRules = parseActiveTaskRules(request)
  const allowedIntents = new Set(
    activeRules.flatMap((rule) => (
      Array.isArray(rule.required_intents) ? rule.required_intents : []
    )),
  )
  const allowedEntities = new Set(
    activeRules.flatMap((rule) => (
      Array.isArray(rule.required_entities) ? rule.required_entities : []
    )),
  )
  const incompleteInput = INCOMPLETE_INPUT_PATTERN.test(request?.user_input?.trim() || '')
  const lowConfidence = typeof response.confidence === 'number'
    && Number.isFinite(response.confidence)
    && response.confidence < minActionableConfidence

  const filteredIntents = Array.isArray(response.understood_intent)
    ? [...new Set(response.understood_intent.filter(
        (intent) => allowedIntents.has(intent)
          && hasIntentEvidence(intent, request?.user_input || ''),
      ))]
    : response.understood_intent
  const filteredEntities = isPlainObject(response.extracted_entities)
    ? Object.fromEntries(
        Object.entries(response.extracted_entities)
          .filter(([name]) => allowedEntities.has(name)),
      )
    : response.extracted_entities
  const actionableIntents = incompleteInput || lowConfidence ? [] : filteredIntents
  const actionableEntities = incompleteInput || lowConfidence ? {} : filteredEntities
  const normalizedFeedback = normalizeFeedback(
    response.language_feedback,
    request?.user_input || '',
  )
  const hasActionableMeaning = Array.isArray(actionableIntents) && actionableIntents.length > 0
    || isPlainObject(actionableEntities) && Object.keys(actionableEntities).length > 0
  const containsOffTopicFeedback = Array.isArray(normalizedFeedback)
    && normalizedFeedback.some((item) => isPlainObject(item) && OFF_TOPIC_PATTERN.test(feedbackText(item)))
  let languageFeedback = !hasActionableMeaning && containsOffTopicFeedback
    ? []
    : normalizedFeedback

  const deterministicWordingFeedback = hasActionableMeaning
    ? createDeterministicWordingFeedback(request?.user_input || '')
    : null
  if (deterministicWordingFeedback
    && Array.isArray(languageFeedback)
    && !languageFeedback.some((item) => item.type === 'wording')) {
    languageFeedback = [...languageFeedback, deterministicWordingFeedback]
  }

  if (incompleteInput && Array.isArray(languageFeedback) && languageFeedback.length === 0) {
    languageFeedback = [{
      type: 'natural_expression',
      severity: 'major',
      description: 'The response is incomplete.',
      suggestion: 'Please complete your response before submitting it.',
      expected: '',
      needs_review: false,
    }]
  }

  return {
    extracted_entities: actionableEntities,
    understood_intent: actionableIntents,
    confidence: response.confidence,
    language_feedback: languageFeedback,
    technical_status: response.technical_status,
  }
}
