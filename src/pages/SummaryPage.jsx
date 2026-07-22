import SummaryLanguageFeedback from '../components/SummaryLanguageFeedback.jsx'
import SummaryRecommendation from '../components/SummaryRecommendation.jsx'
import SummaryReviewPanel from '../components/SummaryReviewPanel.jsx'
import SummaryTaskList from '../components/SummaryTaskList.jsx'
import LessonShell from '../components/LessonShell.jsx'
import { createVocabularyDisplayMap } from '../utils/summaryVocabularyDisplay.js'

const STATUS_CONTENT = {
  fully_completed: { title: '完整完成', description: '你已经完成本课全部现实交流任务。', tone: 'success' },
  passed: { title: '本课已过关', description: '你已经完成大部分现实交流任务。', tone: 'success' },
  not_passed: { title: '需要继续练习', description: '继续练习未完成的现实交流任务。', tone: 'review' },
  interrupted: { title: '继续上次学习', description: '学习进度已经保存，可以继续完成本课。', tone: 'paused' },
}

function SummaryPage({ lessonData, lessonResult, actionNotice, onAction }) {
  if (!lessonResult) {
    return (
      <section className="summary-empty-page">
        <h1>本课总结</h1>
        <p>暂无可展示的课程结果。完成一次 Lesson 后再查看。</p>
      </section>
    )
  }

  const status = STATUS_CONTENT[lessonResult.lesson_status] || STATUS_CONTENT.interrupted
  const languageResult = lessonResult.language_result || {}
  const vocabularyResult = lessonResult.vocabulary_result || {
    total_words: 0, first_try_correct: 0, retry_correct: 0, wrong_words: [], needs_review: [],
  }
  const spellingResult = lessonResult.spelling_result || {
    total_items: 0, first_try_correct: 0, retry_correct: 0, revealed_answers: 0, mistakes: [],
  }
  const taskNameMap = lessonData?.getTaskNameMap?.() || {}
  const vocabularyDisplayMap = createVocabularyDisplayMap(
    lessonData?.getVocabulary?.() || [],
  )
  const finalRestaurantLesson = lessonData.lesson.display.lesson_number === 5
  const displayStatus = finalRestaurantLesson && lessonResult.lesson_status === 'fully_completed'
    ? {
        ...status,
        title: '餐厅场景挑战完成',
        description: '你已经完成 Restaurant 的 5 课学习路径。',
      }
    : status

  return (
    <LessonShell
      className="summary-page"
      lesson={lessonData.lesson}
      step={5}
      title={finalRestaurantLesson ? '场景总结' : '本课总结'}
      subtitle={`${lessonData.lesson.display.scene_name} · Lesson ${lessonData.lesson.display.lesson_number}`}
    >
        <div className="summary-layout">
          <div className="summary-main">
            <section className={`summary-status-banner ${displayStatus.tone}`} aria-label="课程完成状态">
              <span aria-hidden="true">✓</span>
              <div><h2>{displayStatus.title}</h2><p>{displayStatus.description}</p></div>
            </section>
            <SummaryTaskList taskNameMap={taskNameMap} tasks={lessonResult.task_results || []} />
            <SummaryLanguageFeedback languageResult={languageResult} />
            <SummaryReviewPanel
              errors={languageResult.errors || []}
              reviewItems={lessonResult.review_items || []}
              spellingResult={spellingResult}
              vocabularyDisplayMap={vocabularyDisplayMap}
              vocabularyResult={vocabularyResult}
            />
          </div>
          <SummaryRecommendation
            action={lessonResult.recommended_action}
            actionNotice={actionNotice}
            finalLesson={finalRestaurantLesson}
            onAction={onAction}
          />
        </div>
    </LessonShell>
  )
}

export default SummaryPage
