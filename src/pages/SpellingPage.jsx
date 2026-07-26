import { useEffect, useState } from 'react'
import SpellingExercise from '../components/SpellingExercise.jsx'
import SpellingProgressPanel from '../components/SpellingProgressPanel.jsx'
import LessonShell from '../components/LessonShell.jsx'
import { playCourseAudioWithFallback, stopCourseAudio } from '../audio/courseAudio.js'
import {
  applySpellingEvaluation,
  createFinalSpellingResult,
  createTemporarySpellingResult,
  evaluateSpellingAnswer,
} from '../engine/spellingEngine.js'

function SpellingPage({ lessonData, moduleProgress, onComplete, onProgress }) {
  const lesson = lessonData.lesson
  const spelling = lessonData.getSpelling()
  const vocabulary = lessonData.getVocabulary()
  const spellingItems = spelling.dialogues.flatMap((dialogue) => (
    dialogue.items
      .filter((item) => item.required !== false)
      .map((item) => ({ dialogue, item }))
  ))
  const totalItems = spellingItems.length
  const configuredSentenceIds = new Set(spellingItems.map(({ item }) => item.sentence_id))
  const storedAttemptHistory = moduleProgress?.temporary_result?.attempt_history || []
  const storedProgressMatchesCurrentItems = (
    moduleProgress?.temporary_result?.total_items === totalItems
    && storedAttemptHistory.every((attempt) => configuredSentenceIds.has(attempt.sentence_id))
  )
  const restoredProgress = storedProgressMatchesCurrentItems ? moduleProgress : null
  const [currentItemIndex, setCurrentItemIndex] = useState(restoredProgress?.current_item_index || 0)
  const [inputValue, setInputValue] = useState(restoredProgress?.submitted_input || '')
  const [feedback, setFeedback] = useState(restoredProgress?.feedback || null)
  const [temporaryResult, setTemporaryResult] = useState(() => (
    restoredProgress?.temporary_result || createTemporarySpellingResult(totalItems)
  ))
  const [moduleResult, setModuleResult] = useState(null)
  const [audioStatus, setAudioStatus] = useState('idle')
  const currentEntry = spellingItems[currentItemIndex]
  const currentDialogue = currentEntry?.dialogue
  const currentItem = currentEntry?.item
  const targetWord = currentItem
    ? vocabulary.find((word) => word.word.toLowerCase() === currentItem.answer.toLowerCase())
    : null
  const currentAttempts = temporaryResult.attempt_history.filter(
    (attempt) => attempt.sentence_id === currentItem?.sentence_id,
  )
  const currentItemCompleted = currentAttempts.some(
    (attempt) => attempt.result === 'correct' || attempt.needs_review,
  )

  useEffect(() => {
    setAudioStatus('idle')
    return () => stopCourseAudio()
  }, [currentItem?.sentence_id])

  const playCurrentSentence = async () => {
    if (!currentItem?.full_sentence || audioStatus === 'playing') return

    setAudioStatus('playing')
    try {
      await playCourseAudioWithFallback(currentItem.audio, {
        fallbackText: currentItem.full_sentence,
        language: 'en-US',
      })
      setAudioStatus('idle')
    } catch {
      setAudioStatus('error')
    }
  }

  const saveProgress = ({
    nextItemIndex,
    nextTemporaryResult,
    submittedInput,
    nextFeedback,
  }) => {
    const itemAttemptCounts = nextTemporaryResult.attempt_history.reduce((counts, attempt) => ({
      ...counts,
      [attempt.sentence_id]: (counts[attempt.sentence_id] || 0) + 1,
    }), {})
    const completedItemIds = [...new Set(
      nextTemporaryResult.attempt_history
        .filter((attempt) => attempt.result === 'correct' || attempt.needs_review)
        .map((attempt) => attempt.sentence_id),
    )]

    onProgress?.({
      current_item_index: nextItemIndex,
      current_item_number: nextItemIndex + 1,
      current_item_id: spellingItems[nextItemIndex]?.item.sentence_id || null,
      item_attempt_counts: itemAttemptCounts,
      completed_items: completedItemIds,
      temporary_result: nextTemporaryResult,
      submitted_input: submittedInput,
      feedback: nextFeedback,
    })
  }

  const submitSpelling = () => {
    if (currentItemCompleted) return

    if (!inputValue.trim()) {
      setFeedback({ result: 'notice', title: '请输入英文单词', message: '输入后再提交拼写。' })
      return
    }

    const evaluation = evaluateSpellingAnswer({
      item: currentItem,
      userInput: inputValue,
      previousAttemptCount: currentAttempts.length,
      attemptLimit: spelling.attempt_limit,
      caseSensitive: spelling.case_sensitive,
      targetVocabId: targetWord?.vocab_id,
    })

    const nextTemporaryResult = applySpellingEvaluation(temporaryResult, evaluation)
    const persistedFeedback = evaluation.result === 'correct'
      ? {
          result: 'correct',
          title: '拼写正确',
          message: '你已完成当前句子的关键词拼写。',
          fullSentence: currentItem.full_sentence,
        }
      : evaluation.needs_review
        ? {
            result: 'incorrect',
            title: '继续复习这个单词',
            message: '本题已完成三次尝试，正确答案如下。',
            answer: currentItem.answer,
            translation: targetWord?.translation,
            fullSentence: currentItem.full_sentence,
          }
        : {
            result: 'incorrect',
            title: evaluation.attempt === 1 ? '再检查一下拼写' : '请注意每一个字母',
            message: `还可以尝试 ${spelling.attempt_limit - evaluation.attempt} 次。`,
          }

    setTemporaryResult(nextTemporaryResult)

    if (evaluation.result === 'correct') {
      saveProgress({
        nextItemIndex: currentItemIndex,
        nextTemporaryResult,
        submittedInput: evaluation.user_input,
        nextFeedback: persistedFeedback,
      })
      setFeedback({
        result: 'correct',
        title: '拼写正确',
        message: '你已完成当前句子的关键词拼写。',
        fullSentence: currentItem.full_sentence,
      })
      return
    }

    if (evaluation.needs_review) {
      saveProgress({
        nextItemIndex: currentItemIndex,
        nextTemporaryResult,
        submittedInput: evaluation.user_input,
        nextFeedback: persistedFeedback,
      })
      setFeedback({
        result: 'incorrect',
        title: '继续复习这个单词',
        message: '本题已完成三次尝试，正确答案如下。',
        answer: currentItem.answer,
        translation: targetWord?.translation,
        fullSentence: currentItem.full_sentence,
      })
      return
    }

    const remainingAttempts = spelling.attempt_limit - evaluation.attempt
    setFeedback({
      result: 'incorrect',
      title: evaluation.attempt === 1 ? '再检查一下拼写' : '请注意每一个字母',
      message: `还可以尝试 ${remainingAttempts} 次。`,
    })
    saveProgress({
      nextItemIndex: currentItemIndex,
      nextTemporaryResult,
      submittedInput: evaluation.user_input,
      nextFeedback: persistedFeedback,
    })
  }

  const completedSentenceIds = new Set(
    temporaryResult.attempt_history
      .filter((attempt) => attempt.result === 'correct' || attempt.needs_review)
      .map((attempt) => attempt.sentence_id),
  )
  const completedItems = completedSentenceIds.size

  const advanceItem = () => {
    if (!currentItemCompleted) return

    const nextItemIndex = currentItemIndex + 1
    if (nextItemIndex < totalItems) {
      setCurrentItemIndex(nextItemIndex)
      setInputValue('')
      setFeedback(null)
      saveProgress({
        nextItemIndex,
        nextTemporaryResult: temporaryResult,
        submittedInput: '',
        nextFeedback: null,
      })
      return
    }

    const finalResult = createFinalSpellingResult(temporaryResult)
    setModuleResult(finalResult)
    onComplete?.(finalResult)
  }

  return (
    <LessonShell
      className="spelling-page"
      lesson={lesson}
      step={3}
      footer={!moduleResult ? (
        <>
          <button className="primary-action" disabled={currentItemCompleted} onClick={submitSpelling} type="button">提交拼写</button>
          <button className="secondary-action" disabled={!currentItemCompleted} onClick={advanceItem} type="button">
            {currentItemIndex === totalItems - 1 ? '完成拼写' : '下一句'}
          </button>
        </>
      ) : null}
    >
        <div className="spelling-content">
          {moduleResult ? (
            <section className="spelling-exercise spelling-completion" aria-label="拼写训练完成">
              <span aria-hidden="true">✓</span>
              <h2>拼写训练完成</h2>
              <p>本课 {totalItems} 个场景句子填空已全部完成。</p>
              <div className="spelling-completion-details">
                <span>首次正确：{moduleResult.first_try_correct} 个</span>
                <span>重试后正确：{moduleResult.retry_correct} 个</span>
                <span>需要复习：{moduleResult.needs_review.length} 个</span>
              </div>
            </section>
          ) : (
            <SpellingExercise
              dialogue={currentDialogue}
              attemptCount={currentAttempts.length}
              attemptLimit={spelling.attempt_limit}
              feedback={feedback}
              audioStatus={audioStatus}
              inputValue={inputValue}
              item={currentItem}
              itemResolved={currentItemCompleted}
              itemNumber={currentItemIndex + 1}
              onClear={() => {
                setInputValue('')
                setFeedback(null)
              }}
              onPlayAudio={playCurrentSentence}
              onInputChange={(value) => {
                setInputValue(value)
                setFeedback(null)
              }}
              totalItems={totalItems}
            />
          )}
          <SpellingProgressPanel
            attemptCount={currentAttempts.length}
            attemptLimit={spelling.attempt_limit}
            completedItems={moduleResult ? totalItems : completedItems}
            currentItemNumber={currentItemIndex + 1}
            totalItems={totalItems}
          />
        </div>
    </LessonShell>
  )
}

export default SpellingPage
