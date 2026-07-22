import UiIcon from './UiIcon.jsx'
import AppSidebar from './AppSidebar.jsx'

function LessonShell({ lesson, step, title, subtitle, children, footer, className = '' }) {
  const headerTitle = title || `${lesson.display.scene_name} · Lesson ${lesson.display.lesson_number}`
  const headerSubtitle = subtitle ?? lesson.display.title

  return (
    <section className={`lesson-shell ${className}`}>
      <AppSidebar showReset />

      <main className="lesson-workspace">
        <header className="course-header">
          <div className="course-title">
            <span className="course-title-icon"><UiIcon name="restaurant" size={42}/></span>
            <div><h1>{headerTitle}</h1><p>{headerSubtitle}</p></div>
          </div>
          <div className="course-progress" aria-label="课程进度">
            <div className="course-progress-steps">
              {[1, 2, 3, 4, 5].map((number) => (
                <span key={number} className={number === step ? 'active' : number < step ? 'done' : ''}>{number}</span>
              ))}
            </div>
            <small>第 {step} 页 / 共 5 页</small>
          </div>
        </header>
        <div className="lesson-stage">{children}</div>
        {footer && <footer className="lesson-footer">{footer}</footer>}
      </main>
    </section>
  )
}

export default LessonShell
