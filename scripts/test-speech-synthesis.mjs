import assert from 'node:assert/strict'
import { speakCourseText, stopSpeechSynthesis } from '../src/audio/speechSynthesis.js'

class FakeUtterance {
  constructor(text) {
    this.text = text
    this.lang = ''
    this.onend = null
    this.onerror = null
  }
}

const spoken = []
let cancelCount = 0
const runtime = {
  SpeechSynthesisUtterance: FakeUtterance,
  speechSynthesis: {
    cancel() { cancelCount += 1 },
    speak(utterance) {
      spoken.push({ text: utterance.text, lang: utterance.lang })
      utterance.onend?.()
    },
  },
}

const source = await speakCourseText('A table for one, please.', {
  language: 'en-US',
  runtime,
})
assert.equal(source, 'speech_synthesis')
assert.deepEqual(spoken, [{ text: 'A table for one, please.', lang: 'en-US' }])
assert.equal(cancelCount, 1)

stopSpeechSynthesis(runtime)
assert.equal(cancelCount, 2)

await assert.rejects(
  () => speakCourseText('', { runtime }),
  /Speech text is required/,
)
await assert.rejects(
  () => speakCourseText('hello', { runtime: {} }),
  /Speech synthesis is unavailable/,
)

console.log('Speech Synthesis: 6/6 checks passed')
