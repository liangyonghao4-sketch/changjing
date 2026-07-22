import UiIcon from './UiIcon.jsx'

function WordCard({ dialogueWordCount = 0, vocabulary, selectedWord, viewedWords, onSelect, onPlay }) {
  return (
    <aside className="word-card" aria-live="polite">
      <div className="goal-title"><span><UiIcon name="target" size={28}/></span><strong>本课目标词 {vocabulary.length} 个</strong></div>
      {dialogueWordCount > 0 && <p>其余 {dialogueWordCount} 个词将在对话中学习</p>}
      <div className="word-divider" />

      {selectedWord ? (
        <div className="selected-word">
          <strong>{selectedWord.translation}</strong>
          <span>{selectedWord.word}</span>
          {selectedWord.pronunciation?.ipa && <small>{selectedWord.pronunciation.ipa}</small>}
          <button type="button" onClick={() => onPlay(selectedWord)}><UiIcon name="volume" size={20}/>点击单词听发音</button>
        </div>
      ) : (
        <div className="word-prompt">点击图片上的词汇标签学习</div>
      )}

      <div className="word-list" aria-label="目标词列表">
        {vocabulary.map((word) => (
          <button
            className={selectedWord?.word === word.word ? 'selected' : ''}
            key={word.vocab_id}
            type="button"
            onClick={() => onSelect(word)}
          >
            <span>{word.translation}</span>
            <b>{word.word}</b>
            {viewedWords.has(word.word) && <i>✓</i>}
          </button>
        ))}
      </div>
    </aside>
  )
}

export default WordCard
