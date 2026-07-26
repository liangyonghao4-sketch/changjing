export const DEFAULT_LESSON_ID = 'lesson_0001'

export const LESSON_PATHS = Object.freeze({
  lesson_0001: '/content/restaurant/lesson-01/lesson.json',
  lesson_0006: '/content/restaurant/lesson-06/lesson.json',
  lesson_0007: '/content/restaurant/lesson-07/lesson.json',
  lesson_0002: '/content/restaurant/lesson-02/lesson.json',
  lesson_0008: '/content/restaurant/lesson-08/lesson.json',
  lesson_0003: '/content/restaurant/lesson-03/lesson.json',
  lesson_0009: '/content/restaurant/lesson-09/lesson.json',
  lesson_0004: '/content/restaurant/lesson-04/lesson.json',
  lesson_0005: '/content/restaurant/lesson-05/lesson.json',
  lesson_0010: '/content/restaurant/lesson-10/lesson.json',
})

const LESSON_SEQUENCE = Object.freeze(Object.keys(LESSON_PATHS))

export function getNextLessonId(lessonId) {
  const currentIndex = LESSON_SEQUENCE.indexOf(lessonId)
  return currentIndex >= 0 ? LESSON_SEQUENCE[currentIndex + 1] || null : null
}

function validateLesson(lesson) {
  if (!lesson || typeof lesson !== 'object') {
    throw new Error('Lesson data must be an object')
  }

  const requiredFields = [
    'schema_version',
    'lesson_id',
    'display',
    'task_objective',
    'difficulty',
    'content',
    'completion_rules',
  ]

  for (const field of requiredFields) {
    if (!(field in lesson)) {
      throw new Error(`Lesson data is missing required field: ${field}`)
    }
  }

  const contentFields = [
    'scene',
    'vocabulary',
    'recognition',
    'spelling',
    'roleplay',
    'summary',
  ]

  for (const field of contentFields) {
    if (!(field in lesson.content)) {
      throw new Error(`Lesson content is missing required field: ${field}`)
    }
  }

  return lesson
}

export async function loadLesson(lessonId = DEFAULT_LESSON_ID) {
  const lessonPath = LESSON_PATHS[lessonId]
  if (!lessonPath) throw new Error(`Unknown lesson_id: ${lessonId}`)

  const response = await fetch(lessonPath, { cache: 'no-cache' })

  if (!response.ok) {
    throw new Error(`Unable to load lesson data: ${response.status}`)
  }

  const lesson = validateLesson(await response.json())
  if (lesson.lesson_id !== lessonId) {
    throw new Error(`Lesson id mismatch: expected ${lessonId}, received ${lesson.lesson_id}`)
  }

  return lesson
}
