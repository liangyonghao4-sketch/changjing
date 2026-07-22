import assert from 'node:assert/strict'
import {
  analyzePronunciation,
  appendPronunciationFeedback,
  PRONUNCIATION_ANALYSIS_STATUS,
  selectPronunciationTargetWords,
} from '../src/services/pronunciationAnalyzer.js'
import { buildLessonResult } from '../src/engine/lessonResultBuilder.js'

const tableTarget = [{ vocab_id: 'vocab_005', word: 'table' }]

const correct = analyzePronunciation({
  asr_status: 'success',
  transcript: 'A table for one please',
  target_words: tableTarget,
})
assert.equal(correct.status, PRONUNCIATION_ANALYSIS_STATUS.CORRECT)
assert.deepEqual(correct.recognized_targets, ['vocab_005'])
assert.equal(correct.language_feedback.length, 0)

const minorDeviation = analyzePronunciation({
  asr_status: 'success',
  transcript: 'A cable for one please',
  target_words: tableTarget,
})
assert.equal(minorDeviation.status, PRONUNCIATION_ANALYSIS_STATUS.DEVIATION_DETECTED)
assert.equal(minorDeviation.language_feedback.length, 1)
assert.deepEqual(minorDeviation.language_feedback[0], {
  type: 'pronunciation',
  severity: 'minor',
  target_id: 'vocab_005',
  description: '语音识别结果中“cable”可能对应目标词“table”。',
  expected: 'table',
  suggestion: '请放慢速度并清楚说出“table”，可以再听一次标准发音。',
  needs_review: false,
})

const unrecognized = analyzePronunciation({
  asr_status: 'unrecognized',
  transcript: '',
  target_words: tableTarget,
})
assert.equal(unrecognized.status, PRONUNCIATION_ANALYSIS_STATUS.UNRECOGNIZED)
assert.equal(unrecognized.language_feedback.length, 0)

const technicalError = analyzePronunciation({
  asr_status: 'technical_error',
  transcript: '',
  target_words: tableTarget,
})
assert.equal(technicalError.status, PRONUNCIATION_ANALYSIS_STATUS.TECHNICAL_ERROR)
assert.equal(technicalError.language_feedback.length, 0)

const targetNotRecognized = analyzePronunciation({
  asr_status: 'success',
  transcript: 'Just one',
  target_words: tableTarget,
})
assert.equal(targetNotRecognized.status, PRONUNCIATION_ANALYSIS_STATUS.TARGET_NOT_RECOGNIZED)
assert.equal(targetNotRecognized.language_feedback.length, 0)

const selectedTargets = selectPronunciationTargetWords([
  { vocab_id: 'vocab_005', word: 'table', learning_role: 'task_language' },
  { vocab_id: 'vocab_006', word: 'seat', learning_role: 'task_language' },
  { vocab_id: 'vocab_004', word: 'waiter', learning_role: 'scene_context' },
], [{ required_intents: ['request_table', 'request_seat'], required_entities: [] }])
assert.deepEqual(selectedTargets.map((target) => target.word), ['table', 'seat'])

const baseAnalysis = Object.freeze({
  understood_intent: Object.freeze(['request_table']),
  extracted_entities: Object.freeze({}),
  confidence: 0.9,
  language_feedback: Object.freeze([]),
  technical_status: Object.freeze({ status: 'ok', source: 'mock', error_code: null }),
})
const merged = appendPronunciationFeedback(baseAnalysis, minorDeviation)
assert.deepEqual(merged.understood_intent, ['request_table'])
assert.equal(merged.language_feedback[0].type, 'pronunciation')
assert.equal(Object.hasOwn(merged, 'task_completed'), false)

const lessonResult = buildLessonResult({
  recognition_result: {
    total_words: 10,
    first_try_correct: 10,
    retry_correct: 0,
    wrong_words: [],
    needs_review: [],
  },
  spelling_result: {
    total_items: 10,
    first_try_correct: 10,
    retry_correct: 0,
    revealed_answers: 0,
    mistakes: [],
    needs_review: [],
  },
  roleplay_result: {
    completed_states: ['state_001'],
    skipped_tasks: [],
    unverified_tasks: [],
    attempt_history: [{
      task_completed: ['task_001'],
      language_feedback: minorDeviation.language_feedback,
    }],
  },
})
assert.equal(lessonResult.language_result.pronunciation.length, 1)
assert.equal(lessonResult.language_result.pronunciation[0].severity, 'minor')

console.log('Pronunciation Analyzer: 12/12 checks passed')
