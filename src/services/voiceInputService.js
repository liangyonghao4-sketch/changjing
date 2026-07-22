export const VOICE_INPUT_STATUS = Object.freeze({
  IDLE: 'idle',
  LISTENING: 'listening',
  CONFIRMING: 'confirming',
  ERROR: 'error',
})

const ERROR_MESSAGES = Object.freeze({
  unsupported: '当前浏览器不支持语音识别，请使用文本输入。',
  'not-allowed': '麦克风权限未开启，请允许访问后重试。',
  'service-not-allowed': '浏览器禁止使用语音识别服务，请检查权限设置。',
  'audio-capture': '没有检测到可用麦克风，请检查设备连接。',
  'no-speech': '没有识别到英语内容，请重新录音。',
  network: '语音识别服务暂时无法连接，请稍后重试。',
  aborted: '语音输入已取消。',
  unknown: '语音识别暂时不可用，请重试或使用文本输入。',
})

export class VoiceInputError extends Error {
  constructor(code, message = ERROR_MESSAGES[code] || ERROR_MESSAGES.unknown) {
    super(message)
    this.name = 'VoiceInputError'
    this.code = code
    this.technical = true
  }
}

function getSpeechRecognitionConstructor(runtime) {
  return runtime?.SpeechRecognition || runtime?.webkitSpeechRecognition || null
}

export function isVoiceInputSupported(runtime = globalThis) {
  return Boolean(getSpeechRecognitionConstructor(runtime))
}

export function normalizeVoiceInputError(error) {
  if (error instanceof VoiceInputError) return error

  const code = typeof error?.error === 'string'
    ? error.error
    : typeof error?.code === 'string'
      ? error.code
      : 'unknown'

  return new VoiceInputError(code, ERROR_MESSAGES[code] || ERROR_MESSAGES.unknown)
}

function readRecognitionResults(event) {
  const finalParts = []
  const interimParts = []
  const finalConfidences = []

  for (let index = 0; index < event.results.length; index += 1) {
    const result = event.results[index]
    const transcript = result?.[0]?.transcript?.trim()
    if (!transcript) continue

    if (result.isFinal) {
      finalParts.push(transcript)
      const confidence = result?.[0]?.confidence
      if (typeof confidence === 'number' && Number.isFinite(confidence)) {
        finalConfidences.push(confidence)
      }
    }
    else interimParts.push(transcript)
  }

  return {
    finalTranscript: finalParts.join(' ').trim(),
    interimTranscript: interimParts.join(' ').trim(),
    confidence: finalConfidences.length > 0
      ? Math.max(...finalConfidences)
      : null,
  }
}

export function createVoiceInputSession({
  language = 'en-US',
  onInterim = () => {},
  onFinal = () => {},
  onError = () => {},
  onStatusChange = () => {},
  runtime = globalThis,
} = {}) {
  const SpeechRecognition = getSpeechRecognitionConstructor(runtime)
  if (!SpeechRecognition) {
    throw new VoiceInputError('unsupported')
  }

  const recognition = new SpeechRecognition()
  let cancelled = false
  let settled = false

  recognition.lang = language
  recognition.continuous = false
  recognition.interimResults = true
  recognition.maxAlternatives = 1

  recognition.onstart = () => onStatusChange(VOICE_INPUT_STATUS.LISTENING)
  recognition.onresult = (event) => {
    const { finalTranscript, interimTranscript, confidence } = readRecognitionResults(event)
    onInterim(interimTranscript)

    if (finalTranscript && !settled) {
      settled = true
      onFinal({ raw_text: finalTranscript, confidence })
      onStatusChange(VOICE_INPUT_STATUS.CONFIRMING)
    }
  }
  recognition.onerror = (event) => {
    if (cancelled || event?.error === 'aborted') return
    settled = true
    onError(normalizeVoiceInputError(event))
    onStatusChange(VOICE_INPUT_STATUS.ERROR)
  }
  recognition.onend = () => {
    if (!cancelled && !settled) {
      settled = true
      onError(new VoiceInputError('no-speech'))
      onStatusChange(VOICE_INPUT_STATUS.ERROR)
    }
  }

  return {
    start() {
      recognition.start()
    },
    stop() {
      try {
        recognition.stop()
      } catch {
        // The browser may already have ended the one-shot recognition session.
      }
    },
    abort() {
      cancelled = true
      try {
        recognition.abort()
      } catch {
        // Cancelling an already-ended session is still a successful cancellation.
      }
      onStatusChange(VOICE_INPUT_STATUS.IDLE)
    },
  }
}
