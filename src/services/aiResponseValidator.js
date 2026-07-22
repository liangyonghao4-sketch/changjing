const REQUIRED_FIELDS = Object.freeze([
  'extracted_entities',
  'understood_intent',
  'confidence',
  'language_feedback',
  'technical_status',
])

const PRIVILEGED_FIELDS = new Set([
  'task_completed',
  'next_state',
  'lesson_status',
  'lesson_result',
])

const ALLOWED_FEEDBACK_TYPES = new Set([
  'grammar',
  'wording',
  'pronunciation',
  'natural_expression',
])

const ALLOWED_FEEDBACK_SEVERITIES = new Set(['minor', 'major'])

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

export class AiResponseValidationError extends Error {
  constructor(message, errorCode = 'INVALID_AI_RESPONSE', issues = []) {
    super(message)
    this.name = 'AiResponseValidationError'
    this.issues = Object.freeze([...issues])
    this.technical_status = Object.freeze({
      status: 'error',
      source: 'validator',
      error_code: errorCode,
    })
  }
}

function fail(message, errorCode, issues = []) {
  throw new AiResponseValidationError(message, errorCode, issues)
}

function validateRequiredFields(response) {
  const missingFields = REQUIRED_FIELDS.filter((field) => !Object.hasOwn(response, field))
  if (missingFields.length > 0) {
    fail(
      `AI response is missing required fields: ${missingFields.join(', ')}`,
      'MISSING_REQUIRED_FIELDS',
      missingFields,
    )
  }
}

function validateLanguageFeedback(feedback) {
  if (!Array.isArray(feedback)) {
    fail('language_feedback must be an array', 'INVALID_FIELD_TYPE', ['language_feedback'])
  }

  return feedback.map((item, index) => {
    if (!isPlainObject(item)) {
      fail(
        `language_feedback[${index}] must be an object`,
        'INVALID_FIELD_TYPE',
        [`language_feedback[${index}]`],
      )
    }

    if (!ALLOWED_FEEDBACK_TYPES.has(item.type)) {
      fail(
        `language_feedback[${index}].type is invalid`,
        'INVALID_LANGUAGE_FEEDBACK',
        [`language_feedback[${index}].type`],
      )
    }

    if (!ALLOWED_FEEDBACK_SEVERITIES.has(item.severity)) {
      fail(
        `language_feedback[${index}].severity is invalid`,
        'INVALID_LANGUAGE_FEEDBACK',
        [`language_feedback[${index}].severity`],
      )
    }

    const normalized = {
      type: item.type,
      severity: item.severity,
      description: typeof item.description === 'string' ? item.description : '',
      suggestion: typeof item.suggestion === 'string' ? item.suggestion : '',
      expected: typeof item.expected === 'string' ? item.expected : '',
      needs_review: item.needs_review === true,
    }

    return Object.freeze(normalized)
  })
}

function validateTechnicalStatus(technicalStatus) {
  if (!isPlainObject(technicalStatus) || typeof technicalStatus.status !== 'string') {
    fail('technical_status must contain a string status', 'INVALID_FIELD_TYPE', ['technical_status'])
  }

  if (technicalStatus.status !== 'ok') {
    fail(
      'AI response reported a technical failure',
      technicalStatus.error_code || 'AI_TECHNICAL_ERROR',
      ['technical_status'],
    )
  }

  return Object.freeze({
    status: 'ok',
    source: typeof technicalStatus.source === 'string' ? technicalStatus.source : 'unknown',
    error_code: null,
  })
}

/**
 * Validates and reduces AI output to the analysis-only contract.
 * Unknown intents are removed so they cannot affect Task State Machine rules.
 * Structural failures throw before the caller can invoke Task State Machine.
 */
export function validateAiResponse(response, { allowedIntents } = {}) {
  if (!isPlainObject(response)) {
    fail('AI response must be an object', 'INVALID_RESPONSE_TYPE')
  }

  validateRequiredFields(response)

  if (!isPlainObject(response.extracted_entities)) {
    fail('extracted_entities must be an object', 'INVALID_FIELD_TYPE', ['extracted_entities'])
  }

  if (!Array.isArray(response.understood_intent)
    || !response.understood_intent.every((intent) => typeof intent === 'string')) {
    fail('understood_intent must be an array of strings', 'INVALID_FIELD_TYPE', ['understood_intent'])
  }

  if (!Array.isArray(allowedIntents)
    || !allowedIntents.every((intent) => typeof intent === 'string')) {
    fail('allowedIntents must be provided as an array of strings', 'INVALID_VALIDATOR_CONTEXT')
  }

  if (typeof response.confidence !== 'number'
    || !Number.isFinite(response.confidence)
    || response.confidence < 0
    || response.confidence > 1) {
    fail('confidence must be a finite number between 0 and 1', 'INVALID_CONFIDENCE', ['confidence'])
  }

  const allowedIntentSet = new Set(allowedIntents)
  const understoodIntent = [...new Set(response.understood_intent)]
    .filter((intent) => allowedIntentSet.has(intent))
  const languageFeedback = validateLanguageFeedback(response.language_feedback)
  const technicalStatus = validateTechnicalStatus(response.technical_status)

  const validated = {
    extracted_entities: Object.freeze({ ...response.extracted_entities }),
    understood_intent: Object.freeze(understoodIntent),
    confidence: response.confidence,
    language_feedback: Object.freeze(languageFeedback),
    technical_status: technicalStatus,
  }

  for (const field of PRIVILEGED_FIELDS) {
    if (Object.hasOwn(validated, field)) delete validated[field]
  }

  return Object.freeze(validated)
}

export const AI_RESPONSE_REQUIRED_FIELDS = REQUIRED_FIELDS
export const AI_RESPONSE_PRIVILEGED_FIELDS = Object.freeze([...PRIVILEGED_FIELDS])
