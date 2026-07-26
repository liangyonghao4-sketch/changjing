import AppSidebar from '../components/AppSidebar.jsx'
import UiIcon from '../components/UiIcon.jsx'
import { resolveSceneImageUrl } from '../data/assetResolver.js'
import { RESTAURANT_LESSONS } from '../data/productCatalog.js'
import { listLessonAttempts } from '../services/lessonResultStorage.js'

function readCourseProgress() {
  try {
    const attempts = listLessonAttempts()
    const completedIds = new Set(
      attempts.filter((attempt) => attempt.lifecycle_status === 'completed').map((attempt) => attempt.lesson_id),
    )
    const resumable = attempts.find((attempt) => (
      attempt.lifecycle_status === 'learning' || attempt.lifecycle_status === 'interrupted'
    ))
    const firstIncomplete = RESTAURANT_LESSONS.find((lesson) => lesson.available && !completedIds.has(lesson.lesson_id))
    return {
      completedIds,
      resumable,
      currentLesson: RESTAURANT_LESSONS.find((lesson) => lesson.lesson_id === resumable?.lesson_id)
        || firstIncomplete
        || RESTAURANT_LESSONS.at(-1),
    }
  } catch {
    return { completedIds: new Set(), resumable: null, currentLesson: RESTAURANT_LESSONS[0] }
  }
}

function openLesson(lessonId) {
  const url = new URL(window.location.href)
  url.search = ''
  url.searchParams.set('view', 'lesson')
  url.searchParams.set('lesson_id', lessonId)
  window.location.assign(url)
}

function RestaurantCoursePage() {
  const progress = readCourseProgress()
  const searchParams = new URLSearchParams(window.location.search)
  const accessNotice = searchParams.get('notice')
  const requiredLesson = searchParams.get('required_lesson')
  const completedCount = RESTAURANT_LESSONS.filter((lesson) => progress.completedIds.has(lesson.lesson_id)).length
  const currentIndex = RESTAURANT_LESSONS.findIndex((lesson) => lesson.lesson_id === progress.currentLesson.lesson_id)

  return (
    <section className="product-shell">
      <AppSidebar showReset />
      <main className="product-workspace course-path-workspace">
        <header className="product-heading course-path-heading">
          <button type="button" className="back-to-scenes" onClick={() => window.location.assign(window.location.pathname)}>
            <UiIcon name="arrow" size={18}/>返回生活场景
          </button>
          <h1>学习路径</h1>
          <p>按顺序完成课程，学会真实餐厅交流</p>
          {accessNotice === 'prerequisite_incomplete' && (
            <p className="data-status" role="status">
              该课程尚未解锁，请先完成 Lesson {requiredLesson || '前一'}。
            </p>
          )}
          {accessNotice === 'unavailable' && (
            <p className="data-status" role="status">该课程暂未开放。</p>
          )}
        </header>

        <div className="course-path-grid">
          <div className="course-path-main">
            <article className="restaurant-course-banner">
              <img src={resolveSceneImageUrl('assets/images/scenes/lesson-01-entry.webp')} alt="Restaurant 餐厅" />
              <div>
                <h2>Restaurant <span>餐厅</span></h2>
                <p>Lv1–Lv3 · 完整餐厅交流</p>
                <strong>当前进度：<b>{completedCount}</b> / {RESTAURANT_LESSONS.length} 课已完成</strong>
              </div>
              <UiIcon name="restaurant" size={74}/>
            </article>

            <div className="lesson-path-list">
              {RESTAURANT_LESSONS.map((lesson, index) => {
                const completed = progress.completedIds.has(lesson.lesson_id)
                const unlockedByProgress = index === 0 || progress.completedIds.has(RESTAURANT_LESSONS[index - 1].lesson_id)
                const enabled = lesson.available && (unlockedByProgress || progress.resumable?.lesson_id === lesson.lesson_id)
                const current = lesson.lesson_id === progress.currentLesson.lesson_id
                return (
                  <article className={`lesson-path-item${completed ? ' completed' : ''}${current ? ' current' : ''}${!enabled && !completed ? ' locked' : ''}`} key={lesson.lesson_id}>
                    <div className="lesson-path-marker">
                      {lesson.image_path ? <img src={resolveSceneImageUrl(lesson.image_path)} alt=""/> : <UiIcon name={lesson.icon} size={34}/>} 
                      <span>{completed ? '✓' : !enabled ? <UiIcon name="lock" size={17}/> : lesson.lesson_number}</span>
                    </div>
                    <div className="lesson-path-copy">
                      <h3>Lesson {lesson.lesson_number}</h3>
                      <p>{lesson.title}</p>
                    </div>
                    {completed ? (
                      <button type="button" className="lesson-text-action" onClick={() => openLesson(lesson.lesson_id)}>再次学习</button>
                    ) : enabled ? (
                      <button type="button" className="lesson-primary-action" onClick={() => openLesson(lesson.lesson_id)}>
                        {progress.resumable?.lesson_id === lesson.lesson_id ? '继续学习' : '开始学习'}
                      </button>
                    ) : (
                      <span className="lesson-locked-label">
                        {lesson.available ? `完成 Lesson ${index} 后解锁` : '后续课程待开放'}
                      </span>
                    )}
                  </article>
                )
              })}
            </div>
          </div>

          <aside className="current-learning-card">
            <h2>当前学习</h2>
            <div className="current-lesson-visual">
              {progress.currentLesson.image_path
                ? <img src={resolveSceneImageUrl(progress.currentLesson.image_path)} alt="当前课程"/>
                : <UiIcon name={progress.currentLesson.icon} size={64}/>} 
            </div>
            <h3>Restaurant · Lesson {progress.currentLesson.lesson_number}</h3>
            <p>{progress.currentLesson.description}</p>
            <button type="button" onClick={() => openLesson(progress.currentLesson.lesson_id)}>
              {progress.resumable ? '继续学习' : '开始学习'}
            </button>
            <div className="current-learning-total">已完成 <b>{completedCount}</b> / {RESTAURANT_LESSONS.length} 课</div>
          </aside>
        </div>
      </main>
    </section>
  )
}

export default RestaurantCoursePage
