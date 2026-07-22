import UiIcon from './UiIcon.jsx'

function RecognitionQuestion({
  options,
  questionNumber,
  totalQuestions,
  scene,
  selectedVocabId,
  onSelect,
  onPlayAudio,
  audioAvailable,
  audioStatus,
  feedback,
  disabled,
}) {
  return (
    <section className="recognition-question" aria-label="认词题目">
      <div className="recognition-prompt">
        <span className="recognition-prompt-icon"><UiIcon name="volume" size={30}/></span>
        <div>
          <strong>请听发音，选择你听到的单词</strong>
        </div>
      </div>

      <div className="recognition-media-area">
        <button
          className="recognition-audio-button"
          type="button"
          aria-label="播放单词发音"
          onClick={onPlayAudio}
          disabled={!audioAvailable || audioStatus === 'playing'}
        >
          <span className="recognition-wave" aria-hidden="true">
            <UiIcon name="volume" size={48}/>
            <i/><i/><i/><i/><i/><i/><i/><i/><i/>
          </span>
          <span aria-live="polite">
            {audioStatus === 'playing'
              ? '正在播放'
              : audioStatus === 'error'
                ? '播放失败，请重试'
                : audioAvailable
                  ? '点击播放发音'
                  : '暂无发音资源'}
          </span>
        </button>
      </div>

      <div className="recognition-options" aria-label="英文答案选项">
        {options.map((word) => (
          <button
            className={`recognition-option ${selectedVocabId === word.vocab_id ? 'selected' : ''}`}
            key={word.vocab_id}
            type="button"
            onClick={() => onSelect(word.vocab_id)}
            disabled={disabled}
          >
            {word.word}
          </button>
        ))}
      </div>

      {feedback && (
        <div className={`recognition-feedback ${feedback.result}`} role="status">
          <strong>{feedback.title}</strong>
          <span>{feedback.message}</span>
        </div>
      )}
      <span className="recognition-question-count">第 {questionNumber} / {totalQuestions} 题</span>
    </section>
  )
}

export default RecognitionQuestion
