let activeUtterance = null

export function stopSpeechSynthesis(runtime = globalThis) {
  runtime.speechSynthesis?.cancel?.()
  activeUtterance = null
}

export function speakCourseText(text, {
  language = 'en-US',
  runtime = globalThis,
} = {}) {
  if (!text || typeof text !== 'string') {
    return Promise.reject(new Error('Speech text is required'))
  }

  const SpeechSynthesisUtterance = runtime.SpeechSynthesisUtterance
  const speechSynthesis = runtime.speechSynthesis
  if (!SpeechSynthesisUtterance || !speechSynthesis?.speak) {
    return Promise.reject(new Error('Speech synthesis is unavailable'))
  }

  stopSpeechSynthesis(runtime)
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = language
  activeUtterance = utterance

  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (callback, value) => {
      if (settled) return
      settled = true
      if (activeUtterance === utterance) activeUtterance = null
      callback(value)
    }

    utterance.onend = () => finish(resolve, 'speech_synthesis')
    utterance.onerror = (event) => finish(
      reject,
      new Error(`Speech synthesis failed: ${event?.error || 'unknown'}`),
    )
    speechSynthesis.speak(utterance)
  })
}
