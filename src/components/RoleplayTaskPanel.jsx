import UiIcon from './UiIcon.jsx'

const STATUS_LABELS = {
  pending: '待完成',
  completed: '已完成',
  skipped: '已跳过',
}

function RoleplayTaskPanel({ tasks, activeTaskIds, taskStatus }) {
  const completedCount = Object.values(taskStatus).filter((status) => status === 'completed').length

  return (
    <aside className="roleplay-task-panel" aria-label="现实任务进度">
      <div className="roleplay-task-title"><span><UiIcon name="target" size={29}/></span><strong>本课任务 {completedCount} / {tasks.length}</strong></div>
      <p>完成当前餐厅交流任务后，状态会显示在这里。</p>
      <div className="roleplay-task-divider" />

      <h3>当前现实任务</h3>
      <ol className="roleplay-task-list">
        {tasks.map((task, index) => (
          <li className={`${activeTaskIds.includes(task.task_id) ? 'active' : ''} ${taskStatus[task.task_id] || 'pending'}`} key={task.task_id}>
            <span>{index + 1}</span>
            <div>
              <b>{task.description}</b>
              <small>
                {activeTaskIds.includes(task.task_id) && taskStatus[task.task_id] === 'pending' ? '当前任务 · ' : ''}
                {STATUS_LABELS[taskStatus[task.task_id]] || '待完成'}
              </small>
            </div>
          </li>
        ))}
      </ol>

      <div className="roleplay-task-divider" />
      <div className="roleplay-task-note">
        <strong>任务判断说明</strong>
        <p>系统根据表达含义和任务逻辑判断，不要求唯一标准句子。</p>
      </div>
    </aside>
  )
}

export default RoleplayTaskPanel
