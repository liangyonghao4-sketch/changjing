import { useEffect, useState } from 'react'
import { DEFAULT_LESSON_ID, getNextLessonId, loadLesson } from './data/lessonLoader.js'
import { getLessonAccess } from './data/courseAccess.js'
import { createLessonDataInterface } from './engine/lessonDataInterface.js'
import {
  advanceLearningFlow,
  createNewLearningFlow,
  initializeLearningFlow,
  saveLearningFlowProgress,
} from './engine/learningFlowEngine.js'
import RecognitionPage from './pages/RecognitionPage.jsx'
import ProductHomePage from './pages/ProductHomePage.jsx'
import RestaurantCoursePage from './pages/RestaurantCoursePage.jsx'
import RoleplayPage from './pages/RoleplayPage.jsx'
import ScenePage from './pages/ScenePage.jsx'
import SpellingPage from './pages/SpellingPage.jsx'
import SummaryPage from './pages/SummaryPage.jsx'
import { getLessonAttempt, listLessonAttempts } from './services/lessonResultStorage.js'

function readStoredLessonResult(attemptId) {
  try {
    if (attemptId) return getLessonAttempt(attemptId).lesson_result
    return listLessonAttempts().find((attempt) => attempt.lesson_result)?.lesson_result || null
  } catch {
    return null
  }
}

function syncFlowUrl(flow) {
  const url = new URL(window.location.href)

  url.searchParams.set('view', 'lesson')

  if (flow.current_module === 'scene') url.searchParams.delete('page')
  else url.searchParams.set('page', flow.current_module)

  url.searchParams.set('attempt_id', flow.attempt_id)
  url.searchParams.set('lesson_id', flow.lesson_id)
  window.history.replaceState({}, '', url)
}

function readAppView() {
  const searchParams = new URLSearchParams(window.location.search)
  const requestedView = searchParams.get('view')
  if (requestedView === 'restaurant' || requestedView === 'lesson') return requestedView
  if (searchParams.has('lesson_id') || searchParams.has('attempt_id') || searchParams.has('page')) return 'lesson'
  return 'home'
}

function App() {
  const [appView] = useState(readAppView)
  const [lesson, setLesson] = useState(null)
  const [flow, setFlow] = useState(null)
  const [error, setError] = useState('')
  const [summaryNotice, setSummaryNotice] = useState('')

  useEffect(() => {
    if (appView !== 'lesson') return undefined

    let active = true

    const searchParams = new URLSearchParams(window.location.search)
    const requestedLessonId = searchParams.get('lesson_id') || DEFAULT_LESSON_ID
    const access = getLessonAccess(requestedLessonId, listLessonAttempts())

    if (!access.allowed) {
      const url = new URL(window.location.href)
      url.search = ''
      url.searchParams.set('view', 'restaurant')
      url.searchParams.set('notice', access.reason)
      if (access.prerequisite) {
        url.searchParams.set('required_lesson', String(access.prerequisite.lesson_number))
      }
      window.location.replace(url)
      return undefined
    }

    loadLesson(requestedLessonId)
      .then((loadedLesson) => {
        if (!active) return

        const lessonData = createLessonDataInterface(loadedLesson)
        const initialFlow = initializeLearningFlow({
          lesson_id: loadedLesson.lesson_id,
          requested_module: searchParams.get('page') || 'scene',
          attempt_id: searchParams.get('attempt_id') || '',
          lesson_config: loadedLesson,
        })

        setLesson(lessonData)
        setFlow(initialFlow)
        syncFlowUrl(initialFlow)
      })
      .catch(() => {
        if (active) setError('课程数据读取准备失败')
      })

    return () => {
      active = false
    }
  }, [appView])

  const completeCurrentModule = (moduleResult) => {
    if (!flow) return

    try {
      const nextFlow = advanceLearningFlow(flow, { module_result: moduleResult })
      setFlow(nextFlow)
      syncFlowUrl(nextFlow)
    } catch {
      setError('学习流程保存失败，请重试。')
    }
  }

  const saveCurrentModuleProgress = (moduleProgress) => {
    if (!flow) return

    try {
      const updatedFlow = saveLearningFlowProgress(flow, {
        module_progress: { [flow.current_module]: moduleProgress },
      })
      setFlow(updatedFlow)
    } catch {
      setError('学习进度保存失败，请重试。')
    }
  }

  const handleSummaryAction = (action) => {
    if (!flow || !lesson) return

    if (action === 'return_to_course_path') {
      const url = new URL(window.location.href)
      url.search = ''
      url.searchParams.set('view', 'restaurant')
      window.location.assign(url)
      return
    }

    if (action === 'continue_next_lesson' || action === 'continue_learning') {
      const nextLessonId = getNextLessonId(lesson.lesson.lesson_id)
      if (!nextLessonId) {
        const url = new URL(window.location.href)
        url.search = ''
        url.searchParams.set('view', 'restaurant')
        window.location.assign(url)
        return
      }

      const url = new URL(window.location.href)
      url.searchParams.set('lesson_id', nextLessonId)
      url.searchParams.delete('attempt_id')
      url.searchParams.delete('page')
      window.location.assign(url)
      return
    }

    const requestedModule = action === 'review_lesson' ? 'recognition' : 'scene'
    try {
      const nextFlow = createNewLearningFlow({
        lesson_id: lesson.lesson.lesson_id,
        requested_module: requestedModule,
        lesson_config: lesson.lesson,
      })
      setSummaryNotice('')
      setFlow(nextFlow)
      syncFlowUrl(nextFlow)
    } catch {
      setSummaryNotice('暂时无法开始新的学习，请重试。')
    }
  }

  const currentModule = flow?.current_module
  const summaryResult = currentModule === 'summary'
    ? readStoredLessonResult(flow.attempt_id)
    : null

  if (appView === 'home') return <ProductHomePage />
  if (appView === 'restaurant') return <RestaurantCoursePage />

  return (
    <main className="app-shell">
      {error && <p className="data-status">{error}</p>}
      {lesson && currentModule === 'scene' && (
        <ScenePage lessonData={lesson} onComplete={completeCurrentModule} onSkip={completeCurrentModule} />
      )}
      {lesson && currentModule === 'recognition' && (
        <RecognitionPage
          lessonData={lesson}
          moduleProgress={flow.current_module_progress}
          onComplete={completeCurrentModule}
          onProgress={saveCurrentModuleProgress}
        />
      )}
      {lesson && currentModule === 'spelling' && (
        <SpellingPage
          lessonData={lesson}
          moduleProgress={flow.current_module_progress}
          onComplete={completeCurrentModule}
          onProgress={saveCurrentModuleProgress}
        />
      )}
      {lesson && currentModule === 'roleplay' && (
        <RoleplayPage
          lessonData={lesson}
          moduleProgress={flow.current_module_progress}
          sessionContext={flow.session_context}
          onComplete={completeCurrentModule}
          onProgress={saveCurrentModuleProgress}
        />
      )}
      {lesson && currentModule === 'summary' && (
        <SummaryPage
          actionNotice={summaryNotice}
          lessonData={lesson}
          lessonResult={summaryResult}
          onAction={handleSummaryAction}
        />
      )}
      {!error && (!lesson || !flow) && <p className="data-status">正在准备课程数据…</p>}
    </main>
  )
}

export default App
