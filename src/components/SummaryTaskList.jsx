const TASK_STATUS = {
  completed: { icon: '✓', label: '已完成' },
  skipped: { icon: '!', label: '已跳过' },
  unverified: { icon: '…', label: '待确认' },
  failed: { icon: '!', label: '未完成' },
}

function SummaryTaskList({ taskNameMap = {}, tasks }) {
  return (
    <section className="summary-section" aria-label="现实任务完成情况">
      <h2><span>1</span>现实任务完成情况</h2>
      <ul className="summary-task-list">
        {tasks.map((task) => {
          const status = TASK_STATUS[task.status] || TASK_STATUS.unverified
          return (
            <li className={task.status} key={task.task_id}>
              <i>{status.icon}</i>
              <div><b>{taskNameMap[task.task_id] || '未命名任务'}</b><small>尝试 {task.attempt_count} 次</small></div>
              <em>{status.label}</em>
            </li>
          )
        })}
        {tasks.length === 0 && <li className="summary-empty-row">暂无现实任务结果</li>}
      </ul>
    </section>
  )
}

export default SummaryTaskList
