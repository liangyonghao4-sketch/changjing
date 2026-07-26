import AppSidebar from '../components/AppSidebar.jsx'
import UiIcon from '../components/UiIcon.jsx'
import { resolveSceneImageUrl } from '../data/assetResolver.js'
import { PRODUCT_SCENES, RESTAURANT_LESSONS } from '../data/productCatalog.js'
import { listLessonAttempts } from '../services/lessonResultStorage.js'

function readProgress() {
  try {
    const attempts = listLessonAttempts()
    const completedIds = new Set(
      attempts.filter((attempt) => attempt.lifecycle_status === 'completed').map((attempt) => attempt.lesson_id),
    )
    const resumable = attempts.find((attempt) => (
      attempt.lifecycle_status === 'learning' || attempt.lifecycle_status === 'interrupted'
    ))
    const availableLessons = RESTAURANT_LESSONS.filter((lesson) => lesson.available)
    const currentLesson = availableLessons.find((lesson) => lesson.lesson_id === resumable?.lesson_id)
      || availableLessons.find((lesson) => !completedIds.has(lesson.lesson_id))
      || availableLessons.at(-1)

    return {
      completedIds,
      completedCount: RESTAURANT_LESSONS.filter((lesson) => completedIds.has(lesson.lesson_id)).length,
      currentLesson,
      hasResumableAttempt: Boolean(resumable && resumable.lesson_id === currentLesson?.lesson_id),
    }
  } catch {
    return {
      completedIds: new Set(),
      completedCount: 0,
      currentLesson: RESTAURANT_LESSONS[0],
      hasResumableAttempt: false,
    }
  }
}

function openView(view, lessonId = '') {
  const url = new URL(window.location.href)
  url.search = ''
  url.searchParams.set('view', view)
  if (lessonId) url.searchParams.set('lesson_id', lessonId)
  window.location.assign(url)
}

function ProductHomePage() {
  const progress = readProgress()
  const currentLesson = progress.currentLesson
  const progressPercent = Math.max(4, (progress.completedCount / RESTAURANT_LESSONS.length) * 100)

  return (
    <section className="product-shell">
      <AppSidebar showReset />
      <main className="product-workspace">
        <header className="product-heading">
          <h1>场景英语学习</h1>
          <p>通过真实生活场景，练会真正能用的英语</p>
        </header>

        <div className="product-home-grid">
          <div className="product-home-main">
            <article className="continue-card">
              <img src={resolveSceneImageUrl('assets/images/scenes/lesson-01-entry.webp')} alt="餐厅场景" />
              <div className="continue-card-body">
                <span className="section-kicker"><UiIcon name="book" size={22}/>继续学习</span>
                <h2>Restaurant <b>餐厅</b></h2>
                <strong>当前课程：Lesson {currentLesson.lesson_number}</strong>
                <p>{currentLesson.description}</p>
                <div className="continue-progress-row">
                  <span>场景进度&nbsp; {progress.completedCount} / {RESTAURANT_LESSONS.length} 课已完成</span>
                  <div className="mini-progress"><i style={{ width: `${progressPercent}%` }}/></div>
                </div>
              </div>
              <button type="button" onClick={() => openView('lesson', currentLesson.lesson_id)}>
                {progress.hasResumableAttempt ? '继续学习' : progress.completedIds.has(currentLesson.lesson_id) ? '再次学习' : '开始学习'}
              </button>
            </article>

            <section className="scene-library">
              <div className="scene-library-heading">
                <h2>生活场景</h2>
                <p>选择一个场景，学习完成现实任务需要的英语</p>
              </div>
              <div className="scene-card-grid">
                {PRODUCT_SCENES.map((scene) => (
                  <article className={`scene-card ${scene.status}`} key={scene.scene_id}>
                    {scene.image_path ? (
                      <img src={resolveSceneImageUrl(scene.image_path)} alt={`${scene.name_zh}场景`} />
                    ) : (
                      <div className={`scene-placeholder scene-${scene.scene_id}`}>
                        <UiIcon name={scene.icon} size={58}/>
                      </div>
                    )}
                    <h3>{scene.name_en} <span>{scene.name_zh}</span></h3>
                    <div className="scene-card-status">
                      <span>{scene.status === 'learning' ? '学习中' : scene.status === 'updating' ? '持续更新' : '即将开放'}</span>
                      {scene.status === 'learning' && (
                        <button type="button" onClick={() => openView('restaurant')}>进入场景</button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <aside className="learning-overview">
            <h2>我的学习</h2>
            <p>当前阶段</p>
            <strong>Lv1 基础交流</strong>
            <div className="overview-ring" style={{ '--progress': `${Math.max(8, progressPercent)}%` }}>
              <UiIcon name="book" size={34}/>
            </div>
            <ul>
              <li><span><UiIcon name="store" size={20}/>已学习场景</span><b>{progress.completedCount > 0 ? 1 : 0}</b></li>
              <li><span><UiIcon name="restaurant" size={20}/>当前场景</span><b>Restaurant</b></li>
            </ul>
            <button type="button" className="overview-action"><UiIcon name="chart" size={19}/>查看学习报告</button>
          </aside>
        </div>
      </main>
    </section>
  )
}

export default ProductHomePage
