import { analyzeInput } from '../services/aiService.js'
import { applyAiInterpretationPolicy } from '../services/aiInterpretationPolicy.js'
import { validateAiResponse } from '../services/aiResponseValidator.js'
import {
  analyzePronunciation,
  appendPronunciationFeedback,
} from '../services/pronunciationAnalyzer.js'

export async function analyzeRoleplayInput(request, options = {}) {
  const { allowedIntents, pronunciationInput, ...aiServiceOptions } = options
  const response = await analyzeInput(request, aiServiceOptions)
  const interpretedResponse = applyAiInterpretationPolicy(response, request)
  const validatedResponse = validateAiResponse(interpretedResponse, { allowedIntents })

  if (!pronunciationInput) return validatedResponse
  const pronunciationAnalysis = analyzePronunciation(pronunciationInput)
  return appendPronunciationFeedback(validatedResponse, pronunciationAnalysis)
}

export function createTemporaryRoleplayResult(taskIds) {
  return {
    completed_states: [],
    skipped_tasks: [],
    unverified_tasks: [...taskIds],
    attempt_history: [],
  }
}

export function applyRoleplayTurn(
  temporaryResult,
  stateMachineOutput,
  previousStateId,
  { languageFeedback = [], userInput = '' } = {},
) {
  const taskStatus = stateMachineOutput.machine.task_status
  const skippedTasks = Object.entries(taskStatus)
    .filter(([, status]) => status === 'skipped')
    .map(([taskId]) => taskId)
  const unverifiedTasks = Object.entries(taskStatus)
    .filter(([, status]) => status === 'pending')
    .map(([taskId]) => taskId)
  const turnLanguageFeedback = languageFeedback.map((feedback) => ({
    ...feedback,
    user_input: feedback.user_input || userInput,
  }))

  return {
    completed_states: [...stateMachineOutput.machine.completed_states],
    skipped_tasks: skippedTasks,
    unverified_tasks: unverifiedTasks,
    attempt_history: [
      ...temporaryResult.attempt_history,
      {
        state_id: previousStateId,
        task_completed: [...stateMachineOutput.task_completed],
        partially_completed: stateMachineOutput.partially_completed,
        cannot_progress: stateMachineOutput.cannot_progress,
        skipped_tasks: [...stateMachineOutput.skipped_tasks],
        next_state: stateMachineOutput.next_state,
        language_feedback: turnLanguageFeedback,
      },
    ],
  }
}
