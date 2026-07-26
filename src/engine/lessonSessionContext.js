function pickOption(variableConfig, random) {
  const options = Array.isArray(variableConfig?.options) ? variableConfig.options : []
  if (options.length === 0) return null
  const index = Math.min(options.length - 1, Math.floor(random() * options.length))
  return { ...options[index] }
}

export function createLessonSessionContext({
  lesson,
  previousAttempts = [],
  random = Math.random,
} = {}) {
  const roleplay = lesson?.content?.roleplay || {}
  const scenarioVariables = Object.fromEntries(
    Object.entries(roleplay.scenario_variables || {})
      .map(([name, config]) => [name, pickOption(config, random)])
      .filter(([, selection]) => selection),
  )
  const completedAttemptCount = previousAttempts.filter((attempt) => (
    attempt.lesson_id === lesson?.lesson_id
    && attempt.lifecycle_status === 'completed'
  )).length
  const hintLevels = roleplay.hint_policy?.repeat_attempt_levels || ['full']
  const hintLevel = hintLevels[Math.min(completedAttemptCount, hintLevels.length - 1)]
    || roleplay.hint_policy?.fallback
    || 'full'

  return Object.freeze({
    hint_level: hintLevel,
    scenario_variables: Object.freeze(scenarioVariables),
    scenario_brief_zh: Object.freeze(
      Object.values(scenarioVariables)
        .map((selection) => selection.learner_brief_zh)
        .filter(Boolean),
    ),
  })
}

