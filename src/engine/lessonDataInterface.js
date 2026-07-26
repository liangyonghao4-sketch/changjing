/**
 * Read-only data boundary for the Learning Engine.
 * It accepts a validated Lesson configuration and exposes module configuration
 * without implementing the learning flow or mutating user results.
 */
export function createLessonDataInterface(lesson) {
  if (!lesson || typeof lesson !== 'object' || !lesson.content) {
    throw new Error('A valid Lesson configuration is required')
  }

  const taskNameMap = Object.freeze(Object.fromEntries(
    lesson.task_objective.task_list.map((task) => [task.task_id, task.description]),
  ))

  return Object.freeze({
    lesson,
    getScene: () => lesson.content.scene,
    getVocabulary: () => lesson.content.vocabulary,
    getRecognition: () => lesson.content.recognition,
    getSpelling: () => lesson.content.spelling,
    getRoleplay: () => lesson.content.roleplay,
    getSummary: () => lesson.content.summary,
    getTaskObjective: () => lesson.task_objective,
    getTaskLanguageMap: () => lesson.task_language_map || {},
    getTaskNameMap: () => taskNameMap,
    getDifficulty: () => lesson.difficulty,
    getCompletionRules: () => lesson.completion_rules,
  })
}
