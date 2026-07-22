import UiIcon from './UiIcon.jsx'

function SpellingProgressPanel({
  totalItems,
  completedItems = 0,
  currentItemNumber = 1,
  attemptCount = 0,
  attemptLimit = 3,
}) {
  const progress = totalItems ? Math.round((completedItems / totalItems) * 100) : 0

  return (
    <aside className="spelling-progress-panel" aria-label="本课学习进度">
      <div className="spelling-progress-title"><span><UiIcon name="target" size={29}/></span><strong>本课学习进度</strong></div>
      <p className="spelling-progress-count">已完成 <b>{completedItems}</b> / {totalItems} 个填空</p>
      <div className="spelling-progress-track" aria-label={`已完成 ${progress}%`}>
        <span style={{ width: `${progress}%` }} />
      </div>

      <div className="spelling-progress-divider" />

      <h3>当前题目</h3>
      <dl className="spelling-current-status">
        <div><dt>句子</dt><dd>{Math.min(currentItemNumber, totalItems)} / {totalItems}</dd></div>
        <div><dt>已尝试</dt><dd>{attemptCount} / {attemptLimit}</dd></div>
      </dl>

      <div className="spelling-progress-divider compact" />

      <h3>练习规则</h3>
      <ul className="spelling-rules-list">
        <li>每句话只填写一个关键词</li>
        <li>不提供答案选项或目标词表</li>
        <li>第三次仍错误才显示正确答案</li>
      </ul>
    </aside>
  )
}

export default SpellingProgressPanel
