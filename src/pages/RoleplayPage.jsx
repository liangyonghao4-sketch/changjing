import { useEffect, useMemo, useRef, useState } from 'react'
import RoleplayConversation from '../components/RoleplayConversation.jsx'
import RoleplayInputBar from '../components/RoleplayInputBar.jsx'
import RoleplayTaskPanel from '../components/RoleplayTaskPanel.jsx'
import VoiceInputPanel from '../components/VoiceInputPanel.jsx'
import LessonShell from '../components/LessonShell.jsx'
import {
  analyzeRoleplayInput,
  applyRoleplayTurn,
  createTemporaryRoleplayResult,
} from '../engine/roleplayEngine.js'
import {
  createTaskStateMachine,
  processTaskAnalysis,
  startTaskStateMachine,
  submitTaskInput,
} from '../engine/taskStateMachine.js'
import {
  createVoiceInputSession,
  isVoiceInputSupported,
  VOICE_INPUT_STATUS,
} from '../services/voiceInputService.js'
import { selectPronunciationTargetWords } from '../services/pronunciationAnalyzer.js'
import { detectCommunicationStrategy } from '../services/communicationStrategies.js'

function RoleplayPage({ lessonData, moduleProgress, sessionContext, onComplete, onProgress }) {
  const lesson = lessonData.lesson
  const roleplay = lessonData.getRoleplay()
  const taskObjective = lessonData.getTaskObjective()
  const initialMachine = useMemo(() => {
    const baseMachine = startTaskStateMachine(
      createTaskStateMachine(roleplay),
    )

    if (!moduleProgress) return baseMachine

    return {
      ...baseMachine,
      phase: moduleProgress.phase || baseMachine.phase,
      phase_history: moduleProgress.phase_history || baseMachine.phase_history,
      current_state_id: moduleProgress.current_state || baseMachine.current_state_id,
      task_status: { ...baseMachine.task_status, ...(moduleProgress.task_status || {}) },
      failure_attempts: {
        ...baseMachine.failure_attempts,
        ...(moduleProgress.task_attempt_counts || {}),
      },
      completed_states: moduleProgress.completed_states || [],
    }
  }, [roleplay, moduleProgress])
  const firstState = roleplay.states.find((state) => state.state_id === initialMachine.current_state_id)
  const [machine, setMachine] = useState(initialMachine)
  const [temporaryResult, setTemporaryResult] = useState(() => (
    moduleProgress?.temporary_result || createTemporaryRoleplayResult(roleplay.tasks)
  ))
  const [messages, setMessages] = useState(() => (
    moduleProgress?.messages?.length
      ? moduleProgress.messages
      : [{ id: 'message_001', speaker: 'ai', text: firstState.prompt }]
  ))
  const [inputValue, setInputValue] = useState('')
  const [processing, setProcessing] = useState(false)
  const [inputNotice, setInputNotice] = useState('')
  const [voiceStatus, setVoiceStatus] = useState(VOICE_INPUT_STATUS.IDLE)
  const [voiceInterimTranscript, setVoiceInterimTranscript] = useState('')
  const [pendingVoiceInput, setPendingVoiceInput] = useState(null)
  const [voiceError, setVoiceError] = useState('')
  const asrTranscriptsRef = useRef(moduleProgress?.asr_transcripts || [])
  const [, setAsrTranscripts] = useState(asrTranscriptsRef.current)
  const voiceSessionRef = useRef(null)
  const voiceSupported = isVoiceInputSupported()
  const currentState = roleplay.states.find((state) => state.state_id === machine.current_state_id)
  const activeTaskIds = currentState
    ? currentState.active_tasks.filter((taskId) => machine.task_status[taskId] === 'pending')
    : []
  const activeTaskRules = roleplay.task_rules
    .filter((rule) => activeTaskIds.includes(rule.task_id))
  const hintLevel = sessionContext?.hint_level || 'full'
  const responseHint = hintLevel === 'none'
    ? ''
    : activeTaskRules
    .map((rule) => (
      hintLevel === 'reduced'
        ? rule.short_hint_zh || rule.response_hint_zh
        : rule.response_hint_zh
    ))
    .filter(Boolean)
    .join(' ')
  const allowedIntents = activeTaskRules
    .flatMap((rule) => rule.required_intents)

  useEffect(() => () => {
    voiceSessionRef.current?.abort()
  }, [])

  const saveProgress = (
    nextMachine,
    nextTemporaryResult,
    nextMessages,
    nextAsrTranscripts = asrTranscriptsRef.current,
  ) => {
    const completedTasks = Object.entries(nextMachine.task_status)
      .filter(([, status]) => status === 'completed')
      .map(([taskId]) => taskId)

    onProgress?.({
      current_state: nextMachine.current_state_id,
      phase: nextMachine.phase,
      phase_history: nextMachine.phase_history,
      completed_tasks: completedTasks,
      task_status: nextMachine.task_status,
      task_attempt_counts: nextMachine.failure_attempts,
      completed_states: nextMachine.completed_states,
      temporary_result: nextTemporaryResult,
      messages: nextMessages,
      asr_transcripts: nextAsrTranscripts,
    })
  }

  const updateAsrTranscripts = (updater) => {
    const next = typeof updater === 'function'
      ? updater(asrTranscriptsRef.current)
      : updater
    asrTranscriptsRef.current = next
    setAsrTranscripts(next)
    saveProgress(machine, temporaryResult, messages, next)
  }

  const createReply = (output) => {
    if (output.next_state === 'completed') {
      return roleplay.completion_prompt || 'Thank you. You have completed this task.'
    }

    if (output.partially_completed) {
      const remainingRule = roleplay.task_rules.find(
        (rule) => rule.task_id === output.remaining_tasks[0],
      )
      return remainingRule?.follow_up_prompt || 'Could you complete the remaining task?'
    }

    if (output.cannot_progress) {
      const focusedTask = output.remaining_tasks[0]
      const attempts = focusedTask ? output.machine.failure_attempts[focusedTask] : 0
      const focusedRule = roleplay.task_rules.find((rule) => rule.task_id === focusedTask)

      if (focusedRule) {
        return attempts >= 2
          ? focusedRule.simplified_prompt || focusedRule.follow_up_prompt || 'Could you try again?'
          : focusedRule.follow_up_prompt || 'Could you try again?'
      }

      if (output.skipped_tasks.length > 0 && output.next_state !== machine.current_state_id) {
        const nextState = roleplay.states.find((state) => state.state_id === output.next_state)
        return nextState?.prompt || 'Let us continue with the next task.'
      }
      return 'Could you try again?'
    }

    const nextState = roleplay.states.find((state) => state.state_id === output.next_state)
    return nextState?.prompt || 'Let us continue.'
  }

  const sendUserInput = async (confirmedInput, voiceInput = null) => {
    const sourceInput = typeof confirmedInput === 'string' ? confirmedInput : inputValue
    const userInput = sourceInput.trim()
    if (!userInput || processing || machine.phase === 'completed') {
      if (!userInput) setInputNotice('请输入英文回应后再发送。')
      return
    }

    const communicationStrategy = detectCommunicationStrategy(userInput)
    if (communicationStrategy) {
      const focusedRule = activeTaskRules[0]
      const reply = communicationStrategy === 'request_slow'
        ? focusedRule?.simplified_prompt || currentState?.prompt || 'I will say it more slowly.'
        : currentState?.prompt || focusedRule?.follow_up_prompt || 'Of course. I will repeat that.'
      const strategyTurn = messages.length + 1
      const nextMessages = [
        ...messages,
        { id: `strategy_${strategyTurn}_user`, speaker: 'user', text: userInput },
        { id: `strategy_${strategyTurn}_ai`, speaker: 'ai', text: reply },
      ]
      setMessages(nextMessages)
      setInputValue('')
      setInputNotice(
        communicationStrategy === 'request_slow'
          ? '已请求对方说慢一点；本次不计入任务尝试。'
          : '已请求对方重复；本次不计入任务尝试。',
      )
      saveProgress(machine, temporaryResult, nextMessages)
      return
    }

    const previousStateId = machine.current_state_id
    const analyzingMachine = submitTaskInput(machine)
    const turnNumber = temporaryResult.attempt_history.length + 1
    setProcessing(true)
    setInputNotice('')
    setInputValue('')

    try {
      const analysis = await analyzeRoleplayInput({
        user_input: userInput,
        current_state: previousStateId,
        active_tasks: activeTaskIds,
        context: JSON.stringify({
          scenario: roleplay.context,
          scenario_variables: sessionContext?.scenario_variables || {},
          communication_strategies: roleplay.communication_strategies || [],
          active_task_rules: activeTaskRules.map((rule) => ({
            task_id: rule.task_id,
            description: rule.description,
            required_intents: rule.required_intents,
            required_entities: rule.required_entities,
          })),
        }),
      }, {
        allowedIntents,
        pronunciationInput: voiceInput
          ? {
              asr_status: 'success',
              transcript: userInput,
              asr_confidence: voiceInput.confidence,
              target_words: selectPronunciationTargetWords(
                lessonData.getVocabulary(),
                activeTaskRules,
              ),
            }
          : null,
      })
      const output = processTaskAnalysis(analyzingMachine, analysis)
      const nextTemporaryResult = applyRoleplayTurn(
        temporaryResult,
        output,
        previousStateId,
        {
          languageFeedback: analysis.language_feedback,
          userInput,
        },
      )
      const nextMessages = [
        ...messages,
        {
          id: `turn_${turnNumber}_user`,
          speaker: 'user',
          text: userInput,
          languageFeedback: analysis.language_feedback,
        },
        { id: `turn_${turnNumber}_ai`, speaker: 'ai', text: createReply(output) },
      ]

      setMachine(output.machine)
      setTemporaryResult(nextTemporaryResult)
      setMessages(nextMessages)
      saveProgress(output.machine, nextTemporaryResult, nextMessages)

      if (output.next_state === 'completed') {
        onComplete?.(nextTemporaryResult)
      }
    } catch (error) {
      setInputValue(userInput)
      const errorCode = error?.technical_status?.error_code
      const notices = {
        TIMEOUT: 'AI 响应超时，请检查网络后重新发送。',
        NETWORK_ERROR: '无法连接 AI 服务，请检查网络或后端状态。',
        HTTP_401: 'AI 服务鉴权失败，请检查后端 API Key。',
        HTTP_429: 'AI 服务请求过于频繁，请稍后重试。',
        HTTP_502: 'AI 模型服务暂时不可用，请稍后重试。',
        HTTP_503: 'AI 后端尚未配置，请先设置 API Key。',
        INVALID_RESPONSE: 'AI 返回格式异常，本次未计入任务尝试，请重试。',
      }
      setInputNotice(notices[errorCode] || 'AI 分析暂时不可用，本次未计入任务尝试，请重新发送。')
    } finally {
      setProcessing(false)
    }
  }

  const cancelVoiceInput = () => {
    voiceSessionRef.current?.abort()
    voiceSessionRef.current = null

    if (pendingVoiceInput) {
      updateAsrTranscripts((current) => current.map((item) => (
        item.asr_id === pendingVoiceInput.asr_id
          ? { ...item, confirmation_status: 'discarded' }
          : item
      )))
    }

    setVoiceStatus(VOICE_INPUT_STATUS.IDLE)
    setVoiceInterimTranscript('')
    setPendingVoiceInput(null)
    setVoiceError('')
  }

  const startVoiceInput = () => {
    if (!voiceSupported || processing || machine.phase === 'completed') {
      if (!voiceSupported) setInputNotice('当前浏览器不支持语音识别，请使用文本输入。')
      return
    }

    voiceSessionRef.current?.abort()
    setVoiceStatus(VOICE_INPUT_STATUS.LISTENING)
    setVoiceInterimTranscript('')
    setPendingVoiceInput(null)
    setVoiceError('')
    setInputNotice('')

    try {
      const session = createVoiceInputSession({
        onInterim: setVoiceInterimTranscript,
        onFinal: ({ raw_text: rawText, confidence }) => {
          const item = {
            asr_id: `asr_${Date.now()}`,
            raw_text: rawText,
            confidence,
            confirmation_status: 'pending',
            created_at: new Date().toISOString(),
          }
          setPendingVoiceInput(item)
          updateAsrTranscripts((current) => [...current, item])
        },
        onError: (error) => {
          setVoiceError(error.message)
          setPendingVoiceInput(null)
        },
        onStatusChange: setVoiceStatus,
      })
      voiceSessionRef.current = session
      session.start()
    } catch (error) {
      setVoiceError(error.message || '语音识别暂时不可用，请使用文本输入。')
      setVoiceStatus(VOICE_INPUT_STATUS.ERROR)
    }
  }

  const confirmVoiceInput = () => {
    if (!pendingVoiceInput?.raw_text || processing) return

    const confirmedInput = pendingVoiceInput.raw_text
    updateAsrTranscripts((current) => current.map((item) => (
      item.asr_id === pendingVoiceInput.asr_id
        ? { ...item, confirmation_status: 'confirmed' }
        : item
    )))
    voiceSessionRef.current = null
    setVoiceStatus(VOICE_INPUT_STATUS.IDLE)
    setVoiceInterimTranscript('')
    setPendingVoiceInput(null)
    setVoiceError('')
    sendUserInput(confirmedInput, pendingVoiceInput)
  }

  const retryVoiceInput = () => {
    cancelVoiceInput()
    window.setTimeout(startVoiceInput, 0)
  }

  return (
    <LessonShell
      className="roleplay-page"
      lesson={lesson}
      step={4}
      subtitle="AI 场景对话"
    >
        <div className="roleplay-content">
          <div className="roleplay-interaction">
            <RoleplayConversation
              activeTaskCount={activeTaskIds.length}
              aiRole={roleplay.roles.ai}
              messages={messages}
              processing={processing}
              responseHint={machine.phase === 'completed' ? '' : responseHint}
              scenarioBrief={sessionContext?.scenario_brief_zh || []}
              userRole={roleplay.roles.user}
            />
            {inputNotice && <p className="roleplay-input-notice" role="status">{inputNotice}</p>}
            {machine.phase === 'completed' && (
              <div className="roleplay-completion" role="status">
                Roleplay 已完成 · 状态 {temporaryResult.completed_states.length}/{roleplay.states.length}
              </div>
            )}
            <VoiceInputPanel
              error={voiceError}
              interimTranscript={voiceInterimTranscript}
              onCancel={cancelVoiceInput}
              onConfirm={confirmVoiceInput}
              onRetry={retryVoiceInput}
              status={voiceStatus}
              transcript={pendingVoiceInput?.raw_text || ''}
            />
            <RoleplayInputBar
              disabled={processing || machine.phase === 'completed'}
              onChange={(value) => {
                setInputValue(value)
                setInputNotice('')
              }}
              onSend={sendUserInput}
              onVoice={voiceStatus === VOICE_INPUT_STATUS.LISTENING ? cancelVoiceInput : startVoiceInput}
              value={inputValue}
              voiceActive={voiceStatus === VOICE_INPUT_STATUS.LISTENING}
              voiceSupported={voiceSupported}
            />
          </div>
          <RoleplayTaskPanel activeTaskIds={activeTaskIds} tasks={taskObjective.task_list} taskStatus={machine.task_status} />
        </div>
    </LessonShell>
  )
}

export default RoleplayPage
