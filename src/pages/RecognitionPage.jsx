import { useEffect, useState } from 'react'
import RecognitionQuestion from '../components/RecognitionQuestion.jsx'
import RecognitionStatusPanel from '../components/RecognitionStatusPanel.jsx'
import LessonShell from '../components/LessonShell.jsx'
import { playCourseAudioWithFallback, stopCourseAudio } from '../audio/courseAudio.js'
import {
  RECOGNITION_PHASES,
  applyRecognitionEvaluation,
  canCompleteRecognition,
  createFinalRecognitionResult,
  createRecognitionQuestionSet,
  createRecognitionRetryQuestionSet,
  createTemporaryRecognitionResult,
  evaluateRecognitionAnswer,
  getRecognitionRoundAttempts,
} from '../engine/recognitionEngine.js'

function RecognitionPage({ lessonData, moduleProgress, onComplete, onProgress }) {
  const lesson = lessonData.lesson
  const scene = lessonData.getScene()
  const recognitionTargetIds = lessonData.getRecognition().target_vocab_ids
  const configuredDistractorIds = new Set(
    lessonData.getRecognition().distractor_words.map((word) => `distractor_${word}`),
  )
  const storedFirstRoundQuestions = moduleProgress?.first_round_questions || []
  const storedProgressMatchesCurrentTargets = (
    storedFirstRoundQuestions.length === recognitionTargetIds.length
    && storedFirstRoundQuestions.every((question) => (
      recognitionTargetIds.includes(question.target_vocab_id)
      && question.options.some((option) => configuredDistractorIds.has(option.vocab_id))
    ))
  )
  const restoredProgress = storedProgressMatchesCurrentTargets ? moduleProgress : null
  const [firstRoundQuestions] = useState(() => (
    restoredProgress?.first_round_questions?.length
      ? restoredProgress.first_round_questions
      : createRecognitionQuestionSet(lessonData).questions
  ))
  const recognitionSession = {
    questions: firstRoundQuestions,
    total_questions: firstRoundQuestions.length,
  }
  const currentQuestion = recognitionSession.questions[0]
  const [phase, setPhase] = useState(
    restoredProgress?.phase || RECOGNITION_PHASES.FIRST_ROUND,
  )
  const [questionIndex, setQuestionIndex] = useState(
    restoredProgress?.current_question_index || 0,
  )
  const [retryQuestions, setRetryQuestions] = useState(
    restoredProgress?.retry_questions || [],
  )
  const [retryQueue, setRetryQueue] = useState(restoredProgress?.retry_queue || [])
  const [selectedVocabId, setSelectedVocabId] = useState(
    restoredProgress?.submitted_selection || null,
  )
  const [temporaryResult, setTemporaryResult] = useState(() => (
    restoredProgress?.temporary_result
      || createTemporaryRecognitionResult(recognitionSession.total_questions)
  ))
  const [feedback, setFeedback] = useState(restoredProgress?.feedback || null)
  const [moduleResult, setModuleResult] = useState(null)
  const [audioStatus, setAudioStatus] = useState('idle')

  const activeQuestions = phase === RECOGNITION_PHASES.RETRY_ROUND
    ? retryQuestions
    : recognitionSession.questions
  const activeQuestion = activeQuestions[questionIndex] || currentQuestion

  const currentAttempts = getRecognitionRoundAttempts(
    temporaryResult,
    activeQuestion.target_vocab_id,
    phase,
  )
  const currentTargetWord = activeQuestion.options.find(
    (word) => word.vocab_id === activeQuestion.target_vocab_id,
  )
  const currentAudioPath = currentTargetWord?.pronunciation?.audio_path || null
  const currentQuestionClosed = currentAttempts.length > 0

  useEffect(() => {
    setAudioStatus('idle')
    return () => stopCourseAudio()
  }, [activeQuestion.question_id])

  const playCurrentWordAudio = async ({ restart = false } = {}) => {
    if (!currentTargetWord || (!restart && audioStatus === 'playing')) return

    setAudioStatus('playing')
    try {
      await playCourseAudioWithFallback(currentAudioPath, {
        fallbackText: currentTargetWord.word,
        language: currentTargetWord.pronunciation?.accent || 'en-US',
      })
      setAudioStatus('idle')
    } catch {
      setAudioStatus('error')
    }
  }

  const saveProgress = ({
    nextPhase,
    nextQuestionIndex,
    nextRetryQuestions,
    nextRetryQueue,
    nextTemporaryResult,
    nextFeedback,
    submittedSelection,
  }) => {
    onProgress?.({
      phase: nextPhase,
      current_question_index: nextQuestionIndex,
      current_question_number: nextQuestionIndex + 1,
      retry_queue: nextRetryQueue,
      completed_questions: nextTemporaryResult.attempt_history.map((attempt) => ({
        target_vocab_id: attempt.target_vocab_id,
        phase: attempt.phase,
        result: attempt.result,
      })),
      first_round_questions: recognitionSession.questions,
      retry_questions: nextRetryQuestions,
      temporary_result: nextTemporaryResult,
      submitted_selection: submittedSelection,
      feedback: nextFeedback,
    })
  }

  const submitAnswer = () => {
    if (currentQuestionClosed) {
      setFeedback({ result: 'notice', title: '本题已完成', message: '请点击下一题继续。' })
      return
    }

    if (!selectedVocabId) {
      setFeedback({ result: 'notice', title: '请选择一个英文单词', message: '选择后再确认答案。' })
      return
    }

    const evaluation = evaluateRecognitionAnswer(activeQuestion, selectedVocabId, phase)
    const nextTemporaryResult = applyRecognitionEvaluation(temporaryResult, evaluation)
    const nextRetryQueue = phase === RECOGNITION_PHASES.FIRST_ROUND && evaluation.result === 'incorrect'
      ? [...new Set([...retryQueue, activeQuestion.target_vocab_id])]
      : phase === RECOGNITION_PHASES.RETRY_ROUND
        ? retryQueue.filter((vocabId) => vocabId !== activeQuestion.target_vocab_id)
        : retryQueue
    const incorrectFeedback = evaluation.needs_review
      ? {
          result: 'incorrect',
          title: '已加入重点复习',
          message: `正确单词是 ${currentTargetWord.word}。该词已加入重点复习。`,
        }
      : {
          result: 'incorrect',
          title: '本题已记录',
          message: `正确单词是 ${currentTargetWord.word}。该词将在本轮结束后再确认一次。`,
        }
    const persistedFeedback = evaluation.result === 'correct'
      ? { result: 'correct', title: '回答正确', message: '你已正确识别这个单词。' }
      : incorrectFeedback

    setTemporaryResult(nextTemporaryResult)

    if (evaluation.result === 'incorrect') {
      void playCurrentWordAudio({ restart: true })
    }

    if (phase === RECOGNITION_PHASES.FIRST_ROUND && evaluation.result === 'incorrect') {
      setRetryQueue(nextRetryQueue)
    }

    if (phase === RECOGNITION_PHASES.RETRY_ROUND) {
      setRetryQueue(nextRetryQueue)
    }

    if (evaluation.result === 'correct') {
      saveProgress({
        nextPhase: phase,
        nextQuestionIndex: questionIndex,
        nextRetryQuestions: retryQuestions,
        nextRetryQueue,
        nextTemporaryResult,
        nextFeedback: persistedFeedback,
        submittedSelection: selectedVocabId,
      })
      setFeedback({ result: 'correct', title: '答对了', message: '你已正确识别这个单词。' })
      return
    }

    setFeedback(incorrectFeedback)
    saveProgress({
      nextPhase: phase,
      nextQuestionIndex: questionIndex,
      nextRetryQuestions: retryQuestions,
      nextRetryQueue,
      nextTemporaryResult,
      nextFeedback: persistedFeedback,
      submittedSelection: selectedVocabId,
    })
  }

  const completeRecognition = (retryTargetIds = []) => {
    const firstRoundTargetIds = recognitionSession.questions.map((question) => question.target_vocab_id)
    if (!canCompleteRecognition(temporaryResult, firstRoundTargetIds, retryTargetIds)) return

    const finalResult = createFinalRecognitionResult(temporaryResult)
    setModuleResult(finalResult)
    setPhase(RECOGNITION_PHASES.COMPLETED)
    setFeedback(null)
    onComplete?.(finalResult)
  }

  const advanceQuestion = () => {
    const nextQuestionIndex = questionIndex + 1

    if (nextQuestionIndex < activeQuestions.length) {
      setQuestionIndex(nextQuestionIndex)
      setSelectedVocabId(null)
      setFeedback(null)
      saveProgress({
        nextPhase: phase,
        nextQuestionIndex,
        nextRetryQuestions: retryQuestions,
        nextRetryQueue: retryQueue,
        nextTemporaryResult: temporaryResult,
        nextFeedback: null,
        submittedSelection: null,
      })
      return
    }

    if (phase === RECOGNITION_PHASES.FIRST_ROUND && retryQueue.length > 0) {
      const retrySession = createRecognitionRetryQuestionSet(lessonData, retryQueue)
      setRetryQuestions(retrySession.questions)
      setPhase(RECOGNITION_PHASES.RETRY_ROUND)
      setQuestionIndex(0)
      setSelectedVocabId(null)
      setFeedback(null)
      saveProgress({
        nextPhase: RECOGNITION_PHASES.RETRY_ROUND,
        nextQuestionIndex: 0,
        nextRetryQuestions: retrySession.questions,
        nextRetryQueue: retryQueue,
        nextTemporaryResult: temporaryResult,
        nextFeedback: null,
        submittedSelection: null,
      })
      return
    }

    if (phase === RECOGNITION_PHASES.FIRST_ROUND) {
      completeRecognition([])
      return
    }

    if (retryQueue.length === 0) {
      completeRecognition(retryQuestions.map((question) => question.target_vocab_id))
    }
  }

  return (
    <LessonShell
      className="recognition-page"
      lesson={lesson}
      step={2}
      footer={phase !== RECOGNITION_PHASES.COMPLETED ? (
        feedback ? (
          <button className="primary-action" type="button" onClick={advanceQuestion}>下一题</button>
        ) : (
          <button className="primary-action" type="button" onClick={submitAnswer}>确认答案</button>
        )
      ) : null}
    >
        <div className="recognition-content">
          {phase === RECOGNITION_PHASES.COMPLETED ? (
            <section className="recognition-question recognition-completion" aria-label="认词训练完成">
              <span aria-hidden="true">✓</span>
              <h2>认词训练完成</h2>
              <p>本课目标词已完成识别训练。</p>
              <div className="recognition-completion-details">
                <span>首次认对：{moduleResult.first_try_correct} 个</span>
                <span>复测后认对：{moduleResult.retry_correct} 个</span>
                <span>需要加强：{moduleResult.needs_review.length} 个</span>
              </div>
            </section>
          ) : (
            <RecognitionQuestion
              options={activeQuestion.options}
              questionNumber={questionIndex + 1}
              totalQuestions={phase === RECOGNITION_PHASES.RETRY_ROUND ? retryQuestions.length : recognitionSession.total_questions}
              scene={scene}
              selectedVocabId={selectedVocabId}
              onSelect={(vocabId) => {
                if (currentQuestionClosed) return
                setSelectedVocabId(vocabId)
                setFeedback(null)
              }}
              onPlayAudio={playCurrentWordAudio}
              audioAvailable={Boolean(currentTargetWord)}
              audioStatus={audioStatus}
              feedback={feedback}
              disabled={currentQuestionClosed}
            />
          )}
          <RecognitionStatusPanel
            totalQuestions={phase === RECOGNITION_PHASES.RETRY_ROUND ? retryQuestions.length : recognitionSession.total_questions}
            questionNumber={questionIndex + 1}
            phase={phase}
          />
        </div>
    </LessonShell>
  )
}

export default RecognitionPage
