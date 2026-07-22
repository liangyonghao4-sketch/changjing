import assert from 'node:assert/strict'
import {
  createVoiceInputSession,
  isVoiceInputSupported,
  normalizeVoiceInputError,
  VOICE_INPUT_STATUS,
} from '../src/services/voiceInputService.js'

class FakeSpeechRecognition {
  static instance

  constructor() {
    FakeSpeechRecognition.instance = this
  }

  start() {
    this.onstart?.()
  }

  stop() {
    this.onend?.()
  }

  abort() {
    this.onerror?.({ error: 'aborted' })
    this.onend?.()
  }

  emitResult(transcript, isFinal = true, confidence = 0.92) {
    const result = [{ transcript, confidence }]
    result.isFinal = isFinal
    this.onresult?.({ results: [result] })
  }

  emitError(error) {
    this.onerror?.({ error })
  }
}

const runtime = { SpeechRecognition: FakeSpeechRecognition }
assert.equal(isVoiceInputSupported(runtime), true)
assert.equal(isVoiceInputSupported({}), false)

const statuses = []
const finalResults = []
const session = createVoiceInputSession({
  runtime,
  onFinal: (result) => finalResults.push(result),
  onStatusChange: (status) => statuses.push(status),
})
session.start()
FakeSpeechRecognition.instance.emitResult('A table for one, please.')

assert.deepEqual(finalResults, [{ raw_text: 'A table for one, please.', confidence: 0.92 }])
assert.equal('audio' in finalResults[0], false)
assert.equal('recording' in finalResults[0], false)
assert.deepEqual(statuses, [VOICE_INPUT_STATUS.LISTENING, VOICE_INPUT_STATUS.CONFIRMING])

const errors = []
const errorSession = createVoiceInputSession({
  runtime,
  onError: (error) => errors.push(error),
})
errorSession.start()
FakeSpeechRecognition.instance.emitError('network')
assert.equal(errors.length, 1)
assert.equal(errors[0].code, 'network')
assert.equal(errors[0].technical, true)

let abortedErrorCount = 0
const abortedSession = createVoiceInputSession({
  runtime,
  onError: () => { abortedErrorCount += 1 },
})
abortedSession.start()
abortedSession.abort()
assert.equal(abortedErrorCount, 0)

assert.equal(normalizeVoiceInputError({ error: 'no-speech' }).code, 'no-speech')
assert.throws(() => createVoiceInputSession({ runtime: {} }), /不支持语音识别/)

console.log('Voice Input Service: 7/7 checks passed')
