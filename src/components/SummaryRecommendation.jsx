import UiIcon from './UiIcon.jsx'

const ACTIONS = {
  continue_next_lesson: [{ id: 'continue_next_lesson', label: '继续下一课' }],
  continue_or_review: [
    { id: 'continue_learning', label: '继续学习' },
    { id: 'review_lesson', label: '复习本课内容' },
  ],
  retry_incomplete_tasks: [{ id: 'retry_incomplete_tasks', label: '重新练习未完成任务' }],
  resume_lesson: [{ id: 'resume_lesson', label: '继续上次学习' }],
}

function SummaryRecommendation({ action, actionNotice, finalLesson = false, onAction }) {
  const actions = finalLesson && action === 'continue_next_lesson'
    ? [
        { id: 'return_to_course_path', label: '返回学习路径' },
        { id: 'review_lesson', label: '复习餐厅场景' },
      ]
    : ACTIONS[action] || [{ id: 'return_to_lesson', label: '返回课程' }]

  return (
    <aside className="summary-recommendation" aria-label="下一步建议">
      <span className="summary-complete-icon"><UiIcon name="check" size={46}/></span>
      <strong className="summary-complete-label">课程结果已保存</strong>
      <div className="summary-recommendation-divider" />
      <h2><UiIcon name="bulb" size={26}/>下一步建议</h2>
      <p>根据本次学习结果选择下一步操作。</p>
      <div>
        {actions.map((item, index) => (
          <button
            className={index === 0 ? 'primary-action' : 'secondary-action'}
            key={item.id}
            onClick={() => onAction?.(item.id)}
            type="button"
          >
            {item.label}{index === 0 && <UiIcon name="arrow" size={20}/>} 
          </button>
        ))}
      </div>
      {actionNotice && <p className="summary-action-notice" role="status">{actionNotice}</p>}
    </aside>
  )
}

export default SummaryRecommendation
