function VoiceInputPanel({
  error,
  interimTranscript,
  onCancel,
  onConfirm,
  onRetry,
  status,
  transcript,
}) {
  if (status === 'idle') return null

  if (status === 'listening') {
    return (
      <section className="voice-input-panel listening" aria-live="polite">
        <div className="voice-input-heading">
          <span className="voice-pulse" aria-hidden="true" />
          <div>
            <strong>正在听你说英语</strong>
            <p>{interimTranscript || '请在提示音后开始说话。'}</p>
          </div>
        </div>
        <button type="button" onClick={onCancel}>取消录音</button>
      </section>
    )
  }

  if (status === 'confirming') {
    return (
      <section className="voice-input-panel confirming" aria-live="polite">
        <div>
          <strong>请确认识别文本</strong>
          <p className="voice-transcript" lang="en">{transcript}</p>
          <small>确认后才会提交给 AI 进行分析。</small>
        </div>
        <div className="voice-input-actions">
          <button className="secondary" type="button" onClick={onRetry}>重新录音</button>
          <button className="primary" type="button" onClick={onConfirm}>确认并发送</button>
        </div>
      </section>
    )
  }

  return (
    <section className="voice-input-panel error" role="status">
      <div>
        <strong>语音输入未完成</strong>
        <p>{error}</p>
        <small>这次技术异常不会消耗任务尝试次数，也不会记录语言错误。</small>
      </div>
      <div className="voice-input-actions">
        <button className="secondary" type="button" onClick={onCancel}>使用文本</button>
        <button className="primary" type="button" onClick={onRetry}>重新录音</button>
      </div>
    </section>
  )
}

export default VoiceInputPanel
