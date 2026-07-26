import UiIcon from './UiIcon.jsx'

function RoleplayConversation({
  aiRole,
  userRole,
  messages,
  activeTaskCount,
  processing,
  responseHint,
  scenarioBrief,
}) {
  return (
    <section className="roleplay-conversation" aria-label="AI 场景对话">
      <header className="roleplay-context-bar">
        <span><b>AI 角色：</b>{aiRole}</span>
        <span><b>你的角色：</b>{userRole}</span>
        <span><b>当前任务：</b>{activeTaskCount} 个</span>
      </header>
      {scenarioBrief?.length > 0 && (
        <div className="roleplay-response-hint" role="note">
          <UiIcon name="target" size={19}/>
          <div><strong>本次情境</strong><p>{scenarioBrief.join('；')}</p></div>
        </div>
      )}

      <div className="roleplay-history" aria-label="对话记录">
        {messages.map((message) => (
          <div className={`roleplay-message ${message.speaker === 'user' ? 'user-message' : 'ai-message'}`} key={message.id}>
            <div className="roleplay-avatar" aria-hidden="true"><i/><b/></div>
            <div>
              <small>{message.speaker === 'user' ? '顾客' : '餐厅服务员'}</small>
              <p>{message.text}</p>
              {message.languageFeedback?.map((feedback, index) => (
                <span className="roleplay-language-feedback" key={`${message.id}-feedback-${index}`}>
                  {feedback.type === 'pronunciation' ? '发音建议' : '表达建议'}：{feedback.suggestion}
                </span>
              ))}
            </div>
          </div>
        ))}

        {processing && <div className="roleplay-processing" role="status">正在分析你的表达…</div>}
      </div>

      {responseHint && (
        <div className="roleplay-response-hint" role="note">
          <UiIcon name="bulb" size={19}/>
          <div><strong>回答提示</strong><p>{responseHint}</p></div>
        </div>
      )}
    </section>
  )
}

export default RoleplayConversation
