import UiIcon from './UiIcon.jsx'

function SpellingExercise({
  dialogue,
  item,
  itemNumber,
  totalItems,
  inputValue,
  onInputChange,
  onClear,
  feedback,
  itemResolved,
  attemptCount,
  attemptLimit,
  audioStatus,
  onPlayAudio,
}) {
  const remainingAttempts = Math.max(0, attemptLimit - attemptCount)

  return (
    <section className="spelling-exercise" aria-label="对话拼写练习">
      <header className="spelling-exercise-header">
        <div>
          <h2>对话拼写练习</h2>
          <p>根据餐厅场景，输入句子中缺失的英文单词</p>
        </div>
        <button
          className="spelling-audio-button"
          disabled={audioStatus === 'playing'}
          onClick={onPlayAudio}
          type="button"
          title="播放本题完整句子"
        >
          <UiIcon name="volume" size={21}/>
          {audioStatus === 'playing'
            ? '正在播放'
            : audioStatus === 'error'
              ? '播放失败，请重试'
              : '播放完整句子'}
        </button>
      </header>

      <div className="spelling-exercise-divider" />

      <article className="spelling-item">
        <div className="spelling-item-number">{itemNumber}</div>
        <div className="spelling-item-content">
          <div className="spelling-question-meta">
            <p className="spelling-dialogue-title">{dialogue.title}</p>
            <span>第 {itemNumber} / {totalItems} 句</span>
          </div>
          <p className="spelling-blank-sentence">
            <strong>{item.speaker === 'narration' ? '场景：' : `${item.speaker}：`}</strong>
            {item.blank_sentence}
          </p>
          <div className="spelling-input-row">
            <input
              aria-label="输入英文单词"
              autoComplete="off"
              disabled={itemResolved}
              onChange={(event) => onInputChange(event.target.value)}
              placeholder="输入英文单词"
              spellCheck="false"
              type="text"
              value={inputValue}
            />
            <button className="spelling-clear-placeholder" disabled={itemResolved} onClick={onClear} type="button">清空</button>
          </div>
          {feedback ? (
            <div className={`spelling-feedback ${feedback.result}`} aria-live="polite">
              <strong>{feedback.title}</strong>
              <span>{feedback.message}</span>
              {feedback.answer && <span>正确答案：<b>{feedback.answer}</b></span>}
              {feedback.translation && <span>中文释义：{feedback.translation}</span>}
              {feedback.fullSentence && <span>完整句子：{feedback.fullSentence}</span>}
            </div>
          ) : (
            <div className="spelling-feedback-placeholder" aria-live="polite">
              <span>本题还有 {remainingAttempts} 次输入机会</span>
            </div>
          )}
        </div>
      </article>

      <div className="spelling-privacy-note">
        <UiIcon name="bulb" size={20}/>
        <div>
          <strong>独立完成当前句</strong>
          <p>作答前不显示目标词和其他完整句子；提交正确或第三次错误后，才显示完整表达。</p>
        </div>
      </div>
    </section>
  )
}

export default SpellingExercise
