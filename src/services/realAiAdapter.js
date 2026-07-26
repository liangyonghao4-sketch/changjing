const ALLOWED_SEVERITIES = new Set(['minor', 'major'])

export class RealAiAdapterError extends Error {
  constructor(message, errorCode, cause) {
    super(message, cause ? { cause } : undefined)
    this.name = 'RealAiAdapterError'
    this.technical_status = Object.freeze({
      status: 'error',
      source: 'real',
      error_code: errorCode,
    })
  }
}

function normalizeFeedback(feedback) {
  if (!Array.isArray(feedback)) return []

  return feedback
    .filter((item) => item && typeof item.type === 'string')
    .map((item) => Object.freeze({
      type: item.type,
      severity: ALLOWED_SEVERITIES.has(item.severity) ? item.severity : 'minor',
      description: typeof item.description === 'string' ? item.description : '',
      suggestion: typeof item.suggestion === 'string' ? item.suggestion : '',
      expected: typeof item.expected === 'string' ? item.expected : '',
      needs_review: item.needs_review === true,
    }))
}

export function normalizeRealAiResponse(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new RealAiAdapterError('AI service returned an invalid response', 'INVALID_RESPONSE')
  }

  const confidence = Number(payload.confidence)
  if (!Number.isFinite(confidence)) {
    throw new RealAiAdapterError('AI service confidence is invalid', 'INVALID_RESPONSE')
  }

  const remoteStatus = payload.technical_status?.status || 'ok'
  if (remoteStatus !== 'ok') {
    throw new RealAiAdapterError(
      'AI service reported a technical failure',
      payload.technical_status?.error_code || 'REMOTE_ERROR',
    )
  }

  const entities = payload.extracted_entities && typeof payload.extracted_entities === 'object'
    && !Array.isArray(payload.extracted_entities)
    ? payload.extracted_entities
    : {}
  const intents = Array.isArray(payload.understood_intent)
    ? payload.understood_intent.filter((intent) => typeof intent === 'string')
    : []

  return Object.freeze({
    extracted_entities: Object.freeze({ ...entities }),
    understood_intent: Object.freeze([...new Set(intents)]),
    confidence: Math.max(0, Math.min(1, confidence)),
    language_feedback: Object.freeze(normalizeFeedback(payload.language_feedback)),
    technical_status: Object.freeze({
      status: 'ok',
      source: 'real',
      error_code: null,
    }),
  })
}

export async function analyzeUserInputReal(
  request,
  {
    endpoint,
    timeoutMs = 15000,
    fetchImpl = globalThis.fetch,
    retryCount = 1,
    retryDelayMs = 250,
  } = {},
) {
  if (!endpoint) {
    throw new RealAiAdapterError('AI service endpoint is not configured', 'CONFIGURATION_ERROR')
  }

  if (typeof fetchImpl !== 'function') {
    throw new RealAiAdapterError('Fetch is unavailable', 'CONFIGURATION_ERROR')
  }

  const transientErrorCodes = new Set([
    'HTTP_429',
    'HTTP_502',
    'HTTP_503',
    'HTTP_504',
    'NETWORK_ERROR',
    'TIMEOUT',
  ])

  const requestOnce = async () => {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify(request),
        signal: controller.signal,
      })

      if (!response.ok) {
        throw new RealAiAdapterError(
          `AI service request failed with status ${response.status}`,
          `HTTP_${response.status}`,
        )
      }

      let payload
      try {
        payload = await response.json()
      } catch (error) {
        throw new RealAiAdapterError('AI service returned invalid JSON', 'INVALID_RESPONSE', error)
      }

      return normalizeRealAiResponse(payload)
    } catch (error) {
      if (error instanceof RealAiAdapterError) throw error
      if (error?.name === 'AbortError') {
        throw new RealAiAdapterError('AI service request timed out', 'TIMEOUT', error)
      }
      throw new RealAiAdapterError('AI service request failed', 'NETWORK_ERROR', error)
    } finally {
      clearTimeout(timeoutId)
    }
  }

  let lastError
  for (let attempt = 0; attempt <= retryCount; attempt += 1) {
    try {
      return await requestOnce()
    } catch (error) {
      lastError = error
      const shouldRetry = attempt < retryCount
        && transientErrorCodes.has(error?.technical_status?.error_code)
      if (!shouldRetry) throw error
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs))
    }
  }

  throw lastError
}
