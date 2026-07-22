const FINAL_TASK_STATUSES = new Set(['completed', 'skipped'])

function appendPhase(machine, phase) {
  return {
    ...machine,
    phase,
    phase_history: [...machine.phase_history, phase],
  }
}

function getCurrentState(machine) {
  return machine.config.states.find((state) => state.state_id === machine.current_state_id)
}

function normalizeTaskRules(roleplayConfig, taskRules) {
  if (!Array.isArray(taskRules)) {
    throw new Error('Roleplay task_rules configuration is required')
  }

  const rulesById = Object.fromEntries(taskRules.map((rule) => [rule.task_id, rule]))

  return Object.fromEntries(roleplayConfig.tasks.map((taskId) => {
    const rule = rulesById[taskId]
    if (!rule) throw new Error(`Task rule configuration is missing for ${taskId}`)
    if (!rule.description || typeof rule.description !== 'string') {
      throw new Error(`Task rule description is missing for ${taskId}`)
    }
    if (!Array.isArray(rule.required_intents) || !Array.isArray(rule.required_entities)) {
      throw new Error(`Task rule requirements are invalid for ${taskId}`)
    }
    if (rule.required_intents.length + rule.required_entities.length === 0) {
      throw new Error(`Task rule has no completion requirements for ${taskId}`)
    }

    const completionConditions = rule.completion_conditions
    if (!completionConditions || completionConditions.match_mode !== 'any') {
      throw new Error(`Task completion_conditions are invalid for ${taskId}`)
    }

    const requirementCount = rule.required_intents.length + rule.required_entities.length
    const minimumMatches = completionConditions.minimum_matches
    if (!Number.isInteger(minimumMatches) || minimumMatches < 1 || minimumMatches > requirementCount) {
      throw new Error(`Task minimum_matches is invalid for ${taskId}`)
    }

    return [taskId, {
      task_id: taskId,
      description: rule.description,
      required_intents: [...rule.required_intents],
      required_entities: [...rule.required_entities],
      completion_conditions: { ...completionConditions },
    }]
  }))
}

function taskMatchesAnalysis(rule, analysis) {
  const intents = Array.isArray(analysis.understood_intent) ? analysis.understood_intent : []
  const entities = analysis.extracted_entities || {}
  const matchedIntents = rule.required_intents.filter((intent) => intents.includes(intent))
  const matchedEntities = rule.required_entities.filter((entity) => (
    Object.hasOwn(entities, entity) && entities[entity] !== null && entities[entity] !== ''
  ))

  return matchedIntents.length + matchedEntities.length
    >= rule.completion_conditions.minimum_matches
}

function findNextState(config, currentStateId) {
  const currentIndex = config.states.findIndex((state) => state.state_id === currentStateId)
  return config.states[currentIndex + 1] || null
}

function createDecisionOutput(machine, overrides = {}) {
  return {
    machine,
    task_completed: [],
    partially_completed: false,
    cannot_progress: false,
    next_state: machine.current_state_id,
    remaining_tasks: [],
    skipped_tasks: [],
    ...overrides,
  }
}

export function createTaskStateMachine(roleplayConfig, taskRules = roleplayConfig?.task_rules) {
  if (!roleplayConfig || roleplayConfig.mode !== 'task_state_machine') {
    throw new Error('A task_state_machine Roleplay configuration is required')
  }

  const normalizedTaskRules = normalizeTaskRules(roleplayConfig, taskRules)
  const taskStatus = Object.fromEntries(roleplayConfig.tasks.map((taskId) => [taskId, 'pending']))
  const failureAttempts = Object.fromEntries(roleplayConfig.tasks.map((taskId) => [taskId, 0]))

  return {
    config: roleplayConfig,
    task_rules: normalizedTaskRules,
    phase: 'start',
    phase_history: ['start'],
    current_state_id: null,
    task_status: taskStatus,
    failure_attempts: failureAttempts,
    completed_states: [],
  }
}

export function startTaskStateMachine(machine) {
  if (machine.phase !== 'start') {
    throw new Error('Task State Machine can only start from the start phase')
  }

  const firstState = machine.config.states[0]
  if (!firstState) throw new Error('Roleplay configuration must contain at least one state')

  return appendPhase({ ...machine, current_state_id: firstState.state_id }, 'waiting_user')
}

export function submitTaskInput(machine) {
  if (machine.phase !== 'waiting_user') {
    throw new Error('User input is only accepted while waiting_user')
  }

  return appendPhase(machine, 'analyzing')
}

export function processTaskAnalysis(machine, analysis) {
  if (machine.phase !== 'analyzing') {
    throw new Error('AI analysis can only be processed from the analyzing phase')
  }

  const progressingMachine = appendPhase(machine, 'task_progress')
  const currentState = getCurrentState(progressingMachine)
  if (!currentState) throw new Error('Current Roleplay state is missing')

  const pendingTasks = currentState.active_tasks.filter(
    (taskId) => !FINAL_TASK_STATUSES.has(progressingMachine.task_status[taskId]),
  )
  const completedNow = pendingTasks.filter((taskId) => {
    const rule = progressingMachine.task_rules[taskId]
    if (!rule) throw new Error(`Task rule is missing for ${taskId}`)
    return taskMatchesAnalysis(rule, analysis)
  })

  let nextMachine = {
    ...progressingMachine,
    task_status: { ...progressingMachine.task_status },
    failure_attempts: { ...progressingMachine.failure_attempts },
  }

  completedNow.forEach((taskId) => {
    nextMachine.task_status[taskId] = 'completed'
  })

  let skippedNow = []

  if (completedNow.length === 0 && pendingTasks.length > 0) {
    const focusedTaskId = pendingTasks[0]
    const failedAttempts = nextMachine.failure_attempts[focusedTaskId] + 1
    nextMachine.failure_attempts[focusedTaskId] = failedAttempts

    if (failedAttempts >= nextMachine.config.retry_policy.task_retry_limit) {
      nextMachine.task_status[focusedTaskId] = 'skipped'
      skippedNow = [focusedTaskId]
    }
  }

  const remainingTasks = currentState.active_tasks.filter(
    (taskId) => !FINAL_TASK_STATUSES.has(nextMachine.task_status[taskId]),
  )
  const currentStateFinished = remainingTasks.length === 0

  if (currentStateFinished) {
    nextMachine.completed_states = [...new Set([...nextMachine.completed_states, currentState.state_id])]
    const nextConfiguredState = findNextState(nextMachine.config, currentState.state_id)

    if (nextConfiguredState) {
      nextMachine.current_state_id = nextConfiguredState.state_id
      nextMachine = appendPhase(nextMachine, 'waiting_user')
      return createDecisionOutput(nextMachine, {
        task_completed: completedNow,
        cannot_progress: completedNow.length === 0,
        next_state: nextConfiguredState.state_id,
        skipped_tasks: skippedNow,
      })
    }

    nextMachine.current_state_id = null
    nextMachine = appendPhase(nextMachine, 'completed')
    return createDecisionOutput(nextMachine, {
      task_completed: completedNow,
      cannot_progress: completedNow.length === 0,
      next_state: 'completed',
      skipped_tasks: skippedNow,
    })
  }

  nextMachine = appendPhase(nextMachine, 'waiting_user')

  if (completedNow.length > 0) {
    return createDecisionOutput(nextMachine, {
      task_completed: completedNow,
      partially_completed: true,
      next_state: currentState.state_id,
      remaining_tasks: remainingTasks,
    })
  }

  return createDecisionOutput(nextMachine, {
    cannot_progress: true,
    next_state: currentState.state_id,
    remaining_tasks: remainingTasks,
    skipped_tasks: skippedNow,
  })
}
