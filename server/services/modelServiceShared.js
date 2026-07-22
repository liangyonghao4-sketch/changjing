export class ModelServiceError extends Error {
  constructor(message, errorCode = 'MODEL_SERVICE_ERROR', cause) {
    super(message, cause ? { cause } : undefined)
    this.name = 'ModelServiceError'
    this.error_code = errorCode
  }
}

export function providerErrorCode(error, providerName) {
  const prefix = providerName.toUpperCase()

  switch (error?.status) {
    case 400:
      return `${prefix}_INVALID_REQUEST`
    case 401:
      return `${prefix}_AUTHENTICATION_ERROR`
    case 403:
      return `${prefix}_PERMISSION_DENIED`
    case 404:
      return `${prefix}_MODEL_NOT_FOUND`
    case 429:
      return `${prefix}_RATE_LIMITED`
    default:
      return error?.name === 'APIConnectionError'
        ? `${prefix}_CONNECTION_ERROR`
        : `${prefix}_REQUEST_FAILED`
  }
}

export function normalizeModelOutput(output, analysisContext) {
  if (!output || typeof output !== 'object' || Array.isArray(output)) {
    throw new ModelServiceError('Model returned an invalid analysis object', 'INVALID_MODEL_OUTPUT')
  }

  const allowedEntitySet = new Set(analysisContext.allowed_entities)
  const extractedEntities = Object.fromEntries(
    Object.entries(output.extracted_entities || {})
      .filter(([name, value]) => allowedEntitySet.has(name) && value !== null && value !== ''),
  )
  const allowedIntentSet = new Set(analysisContext.allowed_intents)
  const understoodIntent = [...new Set(output.understood_intent || [])]
    .filter((intent) => allowedIntentSet.has(intent))

  return {
    extracted_entities: extractedEntities,
    understood_intent: understoodIntent,
    confidence: output.confidence,
    language_feedback: output.language_feedback,
  }
}
