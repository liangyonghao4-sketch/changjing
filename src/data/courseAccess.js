import { RESTAURANT_LESSONS } from './productCatalog.js'

export function getCompletedLessonIds(attempts = []) {
  return new Set(
    attempts
      .filter((attempt) => attempt?.lifecycle_status === 'completed')
      .map((attempt) => attempt.lesson_id),
  )
}

export function getLessonAccess(lessonId, attempts = []) {
  const lessonIndex = RESTAURANT_LESSONS.findIndex((lesson) => lesson.lesson_id === lessonId)
  if (lessonIndex < 0) {
    return { allowed: false, reason: 'unknown_lesson', lesson: null }
  }

  const lesson = RESTAURANT_LESSONS[lessonIndex]
  if (!lesson.available) {
    return { allowed: false, reason: 'unavailable', lesson }
  }

  const completedIds = getCompletedLessonIds(attempts)
  const prerequisite = lessonIndex > 0 ? RESTAURANT_LESSONS[lessonIndex - 1] : null
  const allowed = !prerequisite
    || completedIds.has(prerequisite.lesson_id)
    || completedIds.has(lesson.lesson_id)

  return {
    allowed,
    reason: allowed ? null : 'prerequisite_incomplete',
    lesson,
    prerequisite,
  }
}

