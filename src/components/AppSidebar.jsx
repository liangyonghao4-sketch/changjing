import UiIcon from './UiIcon.jsx'
import { clearLessonAttempts } from '../services/lessonResultStorage.js'

const NAV_ITEMS = [
  ['book', '课程学习', 'course'],
  ['chat', '对话练习', 'dialogue'],
  ['notebook', '单词本', 'words'],
  ['review', '复习巩固', 'review'],
  ['chart', '学习报告', 'report'],
  ['settings', '设置', 'settings'],
]

function goTo(view) {
  const url = new URL(window.location.href)
  url.search = ''
  if (view !== 'home') url.searchParams.set('view', view)
  window.location.assign(url)
}

function AppSidebar({ activeItem = 'course', showReset = false }) {
  const resetLearningData = () => {
    const confirmed = window.confirm('确定要重置学习数据吗？当前进度和历史学习记录都会被清除。')
    if (!confirmed) return

    try {
      clearLessonAttempts()
      goTo('home')
    } catch {
      window.alert('学习数据重置失败，请稍后重试。')
    }
  }

  return (
    <aside className="app-sidebar" aria-label="产品导航">
      <button className="app-brand app-brand-button" type="button" onClick={() => goTo('home')}>
        <span className="brand-bot"><i/><b/><em/></span>
        <strong>AI 英语学伴</strong>
      </button>
      <nav className="app-nav">
        {NAV_ITEMS.map(([icon, label, id]) => (
          <button
            className={`app-nav-item${id === activeItem ? ' active' : ''}`}
            key={id}
            type="button"
            onClick={() => id === 'course' && goTo('home')}
            aria-disabled={id !== 'course'}
          >
            <UiIcon name={icon} size={24}/><span>{label}</span>
          </button>
        ))}
      </nav>
      {showReset && (
        <button className="reset-learning-data" type="button" onClick={resetLearningData}>
          <UiIcon name="refresh" size={20}/><span>重置学习数据</span>
        </button>
      )}
    </aside>
  )
}

export default AppSidebar

